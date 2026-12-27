"""python -m builder JOB...          Each JOB is a file in builder/jobs, or step:3 for a step of the tutorial.
python -m builder record [N...]   Runs the steps as they are and keeps what they show in seen.json. No model.

Read the result with `git diff` before you keep it."""

import os
import sys
import time

# LangGraph can send everything to LangSmith. Never here.
os.environ["LANGSMITH_TRACING"] = os.environ["LANGCHAIN_TRACING_V2"] = "false"

from dataclasses import replace  # noqa: E402

from vecto.model import model  # noqa: E402
from vecto.settings import SettingsError, read  # noqa: E402

from . import checks  # noqa: E402
from .graph import build  # noqa: E402
from .job import SITE, Job, JobError  # noqa: E402

MODEL = "nvidia/nemotron-3.5-super-vl-120b-a12b"
TRIES = 6


def record(numbers: list[int]) -> int:
    failed = 0
    for number in numbers or range(1, len(list((SITE / "tutorial").glob("step*"))) + 1):
        wrong = checks.record(number)
        print(f"step {number}: {wrong or 'ok'}", flush=True)
        failed += bool(wrong)
    return int(failed > 0)


def main() -> int:
    if sys.argv[1:2] == ["record"]:
        return record([int(one) for one in sys.argv[2:]])
    try:
        settings = replace(read(), model=os.environ.get("BUILDER_MODEL", MODEL), temperature=0.2, max_tokens=32768)
        names = sys.argv[1:]
    except (SettingsError, FileNotFoundError, JobError) as wrong:
        print(wrong)
        return 1
    if not names:
        print(__doc__)
        return 2
    graph = build(model(settings, thinking=os.environ.get("BUILDER_THINKING") != "false"), tries=TRIES)
    failed = 0
    for name in names:
        # Made here and not before: a step needs the files of the step before it.
        job = Job.step(int(name[5:])) if name.startswith("step:") else Job.load(name)
        print(f"== {job.name}", flush=True)
        done, start = {}, time.monotonic()
        for update in graph.stream({"job": job}, stream_mode="updates"):
            for node, part in update.items():
                done |= part
                note = done["wrong"][-1500:] if node == "check" and done["wrong"] else ", ".join(done["files"]) if node == "write" else ""
                print(f"{time.monotonic() - start:4.0f} s  {node} {note}", flush=True)
        # Also a result that failed is kept: a person sees how far it came.
        for path, text in done["files"].items():
            (SITE / path).parent.mkdir(parents=True, exist_ok=True)
            (SITE / path).write_text(text, encoding="utf-8", newline="\n")
        print(f"== {job.name}: {'FAILED' if done['wrong'] else 'passed'} after {done['tries']} tries", flush=True)
        if done["wrong"]:
            failed += 1
            break
    return int(failed > 0)


if __name__ == "__main__":
    sys.exit(main())
