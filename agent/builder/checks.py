"""Runs what the model wrote, in the sandbox, and tells it what was wrong."""

import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from .job import SITE, Job, app_of

ROOT = Path("/opt/vecto-builder")
SANDBOX = Path(__file__).parent / "sandbox.sh"
HEADINGS = ["## What you build", "## How it works", "## If it does not work"]
ALL = "bun run check && bun run build && bun test 2>&1"
# The menu alone: the tutorial that the whole build needs may not be there yet.
MENU = "bun run check && bun test tests/pages.test.ts -t 'guide has a place|menu without|no group' 2>&1"
MOST = 6000  # letters of output that go back to the model


def check(job: Job, files: dict[str, str]) -> str:
    """Empty when all is well, else what failed."""
    work = Path(tempfile.mkdtemp(dir=ROOT / "work"))
    try:
        kind, _, number = job.check.partition(" ")
        if kind == "step":
            return _step(work, int(number), files)
        return _site(work, files, MENU if kind == "menu" else ALL)
    finally:
        shutil.rmtree(work, ignore_errors=True)


def _step(work: Path, number: int, files: dict[str, str]) -> str:
    """The app of one step of the tutorial, really served and called."""
    here = f"tutorial/step{number:02}/"
    text = files.get(f"{here}text.md", "")
    if [line for line in text.splitlines() if line.startswith("## ")] != HEADINGS or not text.startswith(HEADINGS[0]):
        return f"text.md must have exactly these headings: {', '.join(HEADINGS)}"
    if len(text.split()) > 420:
        return "text.md is too long: 350 words at most"
    prepare(work, number, files)
    return run(work, 100, "python", "try_step.py")


def prepare(work: Path, number: int, files: dict[str, str]) -> None:
    here = f"tutorial/step{number:02}/"
    app = app_of(number)
    for gone in files.get(f"{here}gone.txt", "").split():
        app = {path: text for path, text in app.items() if not path.startswith(gone)}
    app |= {path.removeprefix(f"{here}app/"): text for path, text in files.items() if path.startswith(f"{here}app/")}
    _put(work / "app", app)
    shutil.copy(SITE / here / "try.toml", work / "try.toml")
    shutil.copy(SITE / "tutorial/try_step.py", work / "try_step.py")


def record(number: int) -> str:
    """Runs a finished step as it stands in the site, and keeps what a reader sees."""
    work = Path(tempfile.mkdtemp(dir=ROOT / "work"))
    try:
        prepare(work, number, {})
        if not (wrong := run(work, 100, "python", "try_step.py")):
            seen = (work / "seen.json").read_text(encoding="utf-8").replace(str(work), "")
            # Tokens of a run that is over, but Git and a reader do not need them.
            seen = re.sub(r'([A-Za-z0-9_.-]{20})[A-Za-z0-9_.-]{100,}', r"\1...", seen)
            (SITE / f"tutorial/step{number:02}/seen.json").write_text(seen, encoding="utf-8", newline="\n")
        return wrong
    finally:
        shutil.rmtree(work, ignore_errors=True)


def _site(work: Path, files: dict[str, str], command: str = "") -> str:
    tracked = subprocess.run(
        ["git", "-c", "safe.directory=*", "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
        cwd=SITE, capture_output=True, text=True, check=True,
    ).stdout.split("\0")
    for path in filter(None, tracked):
        if (SITE / path).is_file() and not path.startswith(("agent/", "docs/")):
            (work / path).parent.mkdir(parents=True, exist_ok=True)
            shutil.copy(SITE / path, work / path)
    _put(work, files)
    (work / "node_modules").symlink_to(ROOT / "site/node_modules")
    return run(work, 100, "bash", "-c", command or ALL)


def _put(work: Path, files: dict[str, str]) -> None:
    for path, text in files.items():
        (work / path).parent.mkdir(parents=True, exist_ok=True)
        (work / path).write_text(text, encoding="utf-8")


def run(work: Path, seconds: int, *command: str) -> str:
    done = subprocess.run(["bash", SANDBOX, work, str(seconds), *command], capture_output=True, text=True, errors="replace")
    if done.returncode == 0:
        return ""
    said = f"{done.stdout}\n{done.stderr}".replace(str(work), ".").replace(f"{ROOT}/venv/lib/python3.15/site-packages/", "")
    said = re.sub(r"/mnt/\S*|/root/\S*", "(path)", said).strip()
    if done.returncode in (124, 137):
        said += f"\nstopped after {seconds} seconds"
    return said[-MOST:] or f"exit code {done.returncode}"
