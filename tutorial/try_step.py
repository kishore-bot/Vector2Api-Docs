"""Runs one step of the tutorial for real: `try.toml` says which commands and calls, and what must come back.

It writes `seen.json`, what a reader sees. The pages show that file, so they cannot promise something else."""

import json
import re
import subprocess
import sys
import time
import tomllib
from pathlib import Path

HERE = Path(__file__).parent
APP = HERE / "app"
URL = "https://127.0.0.1:8443"
READY = re.compile(r"^\S*ready ", re.M)  # not the "already" of another line
COLOURS = re.compile(r"\x1b\[[0-9;]*m")


def command(line: str, seconds: int = 60) -> tuple[int, str]:
    done = subprocess.run(["bash", "-c", line], cwd=APP, capture_output=True, text=True, timeout=seconds)
    return done.returncode, COLOURS.sub("", done.stdout + done.stderr).strip()


def curl(call: dict) -> list[str]:
    line = ["curl", "-sk", "-X", call.get("method", "GET"), "--max-time", str(call.get("seconds", 20))]
    if token := call.get("token"):
        line += ["-H", f"Authorization: Bearer {token}"]
    if "body" in call:
        line += ["-H", "Content-Type: application/json", "-d", call["body"]]
    return [*line, URL + call["path"]]


def wrong(call: dict, said: str) -> str:
    for part in call.get("has", []):
        if part not in said:
            return f"expected it to contain: {part}"
    for part in call.get("not", []):
        if part in said:
            return f"must not contain: {part}"
    return ""


def main() -> int:
    plan, seen, bad = tomllib.loads((HERE / "try.toml").read_text()), [], []

    def note(what: dict, said: str, status: int, fault: str) -> None:
        seen.append({"say": what.get("say", ""), "run": what.get("show", ""), "status": status, "out": said})
        if fault:
            bad.append(f"{what['show']}\n  {fault}\n  it gave ({status}): {said[-2500:]}")

    for one in plan.get("before", []):
        one.setdefault("show", one["run"])
        code, said = command(one["run"])
        note(one, said, code, wrong(one, said) or ("" if code == one.get("code", 0) or one.get("any_code") else f"expected exit code {one.get('code', 0)}"))
    if bad:
        print("\n\n".join(bad))
        return 1

    if "serve" in plan:
        seen.append({"say": "A second program, in a terminal of its own. Leave it running", "run": plan["serve"], "status": 0, "out": ""})
    beside = subprocess.Popen(["bash", "-c", plan["serve"]], cwd=APP) if "serve" in plan else None
    if plan.get("call"):
        log = (HERE / "server.log").open("w+")
        server = subprocess.Popen(["vector2", "dev"], cwd=APP, stdout=log, stderr=log)
        try:
            for _ in range(150):
                text = (HERE / "server.log").read_text()
                if READY.search(text) or server.poll() is not None:
                    break
                time.sleep(0.1)
            if not READY.search(text):
                print(f"`vector2 dev` did not start:\n{COLOURS.sub('', text)[-4000:]}")
                return 1
            kept: dict[str, str] = {}
            for call in plan["call"]:
                for name, value in kept.items():
                    call = {k: v.replace("{" + name + "}", value) if isinstance(v, str) else v for k, v in call.items()}
                time.sleep(call.get("wait", 0))
                # In the background: what a stream shows while the other calls run.
                if call.get("during"):
                    stream = subprocess.Popen(curl(call), stdout=subprocess.PIPE, text=True)
                    time.sleep(0.7)
                    done = subprocess.run(curl(call["during"]), capture_output=True, text=True)
                    said, status = stream.communicate()[0].strip(), 200
                else:
                    done = subprocess.run([*curl(call), "-w", "\n%{http_code}"], capture_output=True, text=True)
                    said, _, code = done.stdout.rpartition("\n")
                    status = int(code or 0)
                call["show"] = f"{call.get('method', 'GET')} {call['path']}"
                fault = wrong(call, said) or ("" if status == call.get("status", 200) else f"expected status {call.get('status', 200)}")
                note(call, said, status, fault)
                seen[-1] |= {key: call[key] for key in ("body", "token", "during") if key in call}
                if found := call.get("keep") and re.search(call["keep"]["find"], said):
                    kept[call["keep"]["name"]] = found[1]
            text = COLOURS.sub("", (HERE / "server.log").read_text())
            if fault := wrong(plan.get("log", {}), text):
                bad.append(f"the output of the server: {fault}\n{text[-2500:]}")
            if bad:
                bad.append(f"the output of the server:\n{text[-3000:]}")
        finally:
            server.terminate()
            try:
                server.wait(10)
            except subprocess.TimeoutExpired:
                server.kill()

    if beside:
        beside.kill()
    for one in plan.get("after", []):
        one.setdefault("show", one["run"])
        code, said = command(one["run"])
        note(one, said, code, wrong(one, said) or ("" if code == one.get("code", 0) or one.get("any_code") else f"expected exit code {one.get('code', 0)}"))
    (HERE / "seen.json").write_text(json.dumps(seen, indent=1))
    print("\n\n".join(bad))
    return int(bool(bad))


if __name__ == "__main__":
    sys.exit(main())
