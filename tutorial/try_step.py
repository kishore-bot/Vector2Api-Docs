"""Runs one step of the tutorial for real: `try.toml` says which commands and calls, and what must come back.

It writes `seen.json`, what a reader sees. The pages show that file, so they cannot promise something else.

The book uses it too: `try_step.py FOLDER` runs the `try.toml` of another folder. There an entry of `before` and
`after` may name its app folder (`app = "app_wrong"`), and with `hashes = true` a run that ends well writes `ran.json`:
which files and answers belong together. `TRY_PORT` is the port to serve on; what is written down says 8443."""

import hashlib
import itertools
import json
import os
import re
import subprocess
import sys
import time
import tomllib
from pathlib import Path

HERE = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parent).resolve()
APP = HERE / "app"
PORT = os.environ.get("TRY_PORT", "8443")
URL = f"https://127.0.0.1:{PORT}"
READY = re.compile(r"^\S*ready ", re.M)  # not the "already" of another line
COLOURS = re.compile(r"\x1b\[[0-9;]*m")


def clean(text: str) -> str:
    """What a reader sees: no colours, the port of `vector2 dev`, and file names without the folder of this run."""
    text = re.sub(re.escape(str(HERE)) + r"/app[^/\s]*/", "", COLOURS.sub("", text))
    text = re.sub(r"/tmp/vecto-book-[\w-]+/", "", text)
    text = re.sub(r"/[^\s\"]*/site-packages/", "site-packages/", text)
    return text.replace(f":{PORT}", ":8443").strip()


def command(line: str, app: str = "app", seconds: int = 300) -> tuple[int, str]:
    # One pipe for both, so the lines stand in the order a terminal shows.
    done = subprocess.run(["bash", "-c", line], cwd=HERE / app, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=seconds)
    return done.returncode, clean(done.stdout)


def sources() -> list[Path]:
    """The files of the apps, before anything ran: what a run makes is not one of them."""
    made = {".vector", "migrations", "__pycache__", "secrets.toml"}  # what a run makes: keys, migrations, caches
    return [p for p in HERE.glob("app*/**/*") if p.is_file() and not made & set(p.parts) and p.suffix not in (".db", ".db-shm", ".db-wal")]


def digests(apps: list[Path]) -> dict[str, str]:
    """A hash of each file of the apps, of the plan and of what was seen. Line ends do not count."""
    files = [*apps, HERE / "seen.json", HERE / "try.toml"]
    return {
        p.relative_to(HERE).as_posix(): hashlib.sha256(p.read_bytes().replace(b"\r\n", b"\n")).hexdigest()
        for p in sorted(files)
    }


def curl(call: dict) -> list[str]:
    line = ["curl", "-sk", "-X", call.get("method", "GET"), "--max-time", str(call.get("seconds", 20))]
    if token := call.get("token"):
        line += ["-H", f"Authorization: Bearer {token}"]
    if "body" in call:
        line += ["-H", "Content-Type: application/json", "-d", call["body"]]
    for part in call.get("form", []):
        line += ["-F", part]
    for header in call.get("headers", []):
        line += ["-H", header]
    return [*line, URL + call["path"]]


def wrong(call: dict, said: str) -> str:
    for part in call.get("has", []):
        if part not in said:
            return f"expected it to contain: {part}"
    for part in call.get("not", []):
        if part in said:
            return f"must not contain: {part}"
    return ""


def serve(app: str, calls: list, plan: dict, note, seen: list, bad: list) -> bool:
    """Starts `vector2 dev` in one app folder, sends its calls, and stops it. False: it did not start."""
    log = (HERE / "server.log").open("w+")
    port = ["--port", PORT] if "TRY_PORT" in os.environ else []
    server = subprocess.Popen(["vector2", "dev", *port], cwd=HERE / app, stdout=log, stderr=log)
    try:
        for _ in range(150):
            text = (HERE / "server.log").read_text()
            if READY.search(text) or server.poll() is not None:
                break
            time.sleep(0.1)
        if not READY.search(text):
            print(f"`vector2 dev` did not start:\n{COLOURS.sub('', text)[-4000:]}")
            return False
        kept: dict[str, str] = {}
        for call in calls:
            for name, value in kept.items():
                call = {k: v.replace("{" + name + "}", value) if isinstance(v, str) else v for k, v in call.items()}
            time.sleep(call.get("wait", 0))
            # A program of the reader, run while the server serves. It finds the server in BASE.
            if "run" in call:
                done = subprocess.run(["bash", "-c", call["run"]], cwd=HERE / app, stdout=subprocess.PIPE,
                                      stderr=subprocess.STDOUT, text=True, timeout=120, env={**os.environ, "BASE": URL})
                call.setdefault("show", call["run"])
                said = clean(done.stdout)
                fault = wrong(call, said) or ("" if done.returncode == call.get("code", 0) else f"expected exit code {call.get('code', 0)}")
                note(call, said, done.returncode, fault)
                continue
            # In the background: what a stream shows while the other calls run.
            if call.get("during"):
                stream = subprocess.Popen(curl(call), stdout=subprocess.PIPE, text=True)
                time.sleep(0.7)
                done = subprocess.run(curl(call["during"]), capture_output=True, text=True)
                said, status = stream.communicate()[0].strip(), 200
            else:
                head = HERE / "head.txt"
                # In the chapter folder: a form may name a file that a `before` command made there.
                done = subprocess.run([*curl(call), "-D", str(head), "-w", "\n%{http_code}"], cwd=HERE, capture_output=True, text=True)
                said, _, code = done.stdout.rpartition("\n")
                status = int(code or 0)
                # `answers = ["location"]`: headers of the answer that a reader should see, above the body.
                if wanted := call.get("answers"):
                    lines = [one for one in head.read_text().splitlines() if one.partition(":")[0].lower() in wanted]
                    said = "\n".join([*lines, said]).strip()
            said = clean(said)
            call["show"] = f"{call.get('method', 'GET')} {call['path']}"
            fault = wrong(call, said) or ("" if status == call.get("status", 200) else f"expected status {call.get('status', 200)}")
            note(call, said, status, fault)
            seen[-1] |= {key: call[key] for key in ("body", "token", "during", "headers", "form") if key in call}
            if found := call.get("keep") and re.search(call["keep"]["find"], said):
                kept[call["keep"]["name"]] = found[1]
        text = clean((HERE / "server.log").read_text())
        if app == "app" and (name := plan.get("ready")):
            lines = "\n".join(line for line in text.splitlines() if READY.match(line))
            note({"name": name, "show": "vector2 dev"}, lines, 0, "")
        if app == "app" and (fault := wrong(plan.get("log", {}), text)):
            bad.append(f"the output of the server: {fault}\n{text[-2500:]}")
        if bad:
            bad.append(f"the output of the server:\n{text[-3000:]}")
    finally:
        server.terminate()
        try:
            server.wait(10)
        except subprocess.TimeoutExpired:
            server.kill()
    # `output = "name"`: all that the server printed, also while it stopped.
    if app == "app" and (name := plan.get("output")):
        note({"name": name, "show": "vector2 dev"}, clean((HERE / "server.log").read_text()), 0, "")
    return True


def main() -> int:
    plan, seen, bad = tomllib.loads((HERE / "try.toml").read_text()), [], []
    apps = sources()
    # A run starts with empty databases: a user of the last run would make the sign-up of this run fail.
    for db in HERE.glob("app*/**/*.db*"):
        db.unlink(missing_ok=True)

    # An old proof must not stand beside new files: only a run that ends well writes it again.
    if plan.get("hashes"):
        (HERE / "ran.json").unlink(missing_ok=True)

    def note(what: dict, said: str, status: int, fault: str) -> None:
        if (name := what.get("name")) and any(one.get("name") == name for one in seen):
            bad.append(f"two entries are named {name}")
        seen.append({"say": what.get("say", ""), "run": what.get("show", ""), "status": status, "out": said})
        if name:
            seen[-1]["name"] = name
        if fault:
            bad.append(f"{what['show']}\n  {fault}\n  it gave ({status}): {said[-2500:]}")

    for one in plan.get("before", []):
        one.setdefault("show", one["run"])
        code, said = command(one["run"], one.get("app", "app"))
        note(one, said, code, wrong(one, said) or ("" if code == one.get("code", 0) or one.get("any_code") else f"expected exit code {one.get('code', 0)}"))
    if bad:
        print("\n\n".join(bad))
        return 1

    if "serve" in plan:
        seen.append({"say": "A second program, in a terminal of its own. Leave it running", "run": plan["serve"], "status": 0, "out": ""})
    beside = subprocess.Popen(["bash", "-c", plan["serve"]], cwd=APP) if "serve" in plan else None
    # Calls that stand one after the other with the same `app` go to one server of that folder.
    for app, group in itertools.groupby(plan.get("call", []), lambda one: one.get("app", "app")):
        if not serve(app, list(group), plan, note, seen, bad):
            return 1

    if beside:
        beside.kill()
    for one in plan.get("after", []):
        one.setdefault("show", one["run"])
        code, said = command(one["run"], one.get("app", "app"))
        note(one, said, code, wrong(one, said) or ("" if code == one.get("code", 0) or one.get("any_code") else f"expected exit code {one.get('code', 0)}"))
    (HERE / "seen.json").write_text(json.dumps(seen, indent=1))
    if plan.get("hashes") and not bad:
        (HERE / "ran.json").write_text(json.dumps(digests(apps), indent=1) + "\n")
    print("\n\n".join(bad))
    return int(bool(bad))


if __name__ == "__main__":
    sys.exit(main())
