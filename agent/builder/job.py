"""A job for the builder: what to write, what to read, where it may write and how it is checked."""

import tomllib
from collections.abc import Sequence
from dataclasses import dataclass, field
from fnmatch import fnmatch
from pathlib import Path, PurePosixPath

SITE = Path(__file__).parent.parent.parent
JOBS = Path(__file__).parent / "jobs"
# Whatever a job says: these are never sent to a model ...
SECRET = (".env*", "*/.env*", ".git/*", ".claude/*", "*/.claude/*")
# ... and these are never written by one: it must not change its own tests or rules.
FIXED = (*SECRET, "agent/*", "node_modules/*", "tests/*", "tutorial/try_step.py", "*/try.toml", "package.json", "bun.lock")


class JobError(Exception):
    """The job, or a file that the model wants to write, is not allowed. The text goes back to the model."""


@dataclass(frozen=True)
class Job:
    name: str
    goal: str
    writes: list[str]
    check: str  # "site", or "step 3"
    reads: list[str] = field(default_factory=list)
    # More files to show, by path: what a step of the tutorial already has.
    shown: dict[str, str] = field(default_factory=dict)

    @classmethod
    def load(cls, name: str) -> "Job":
        return cls(name=name, **tomllib.loads((JOBS / f"{name}.toml").read_text(encoding="utf-8")))

    @classmethod
    def step(cls, number: int) -> "Job":
        """One step of the tutorial, from tutorial/plan.toml."""
        plan = tomllib.loads((SITE / "tutorial/plan.toml").read_text(encoding="utf-8"))
        one, here = plan["step"][number - 1], f"tutorial/step{number:02}"
        app = {f"{here}/app/{path}": text for path, text in app_of(number).items()}
        goal = f"{plan['all']}\nEvery path starts with `{here}/`: the app is in `{here}/app/`, the text is `{here}/text.md`, a list of files that go is `{here}/gone.txt`.\n\nStep {number} of {len(plan['step'])}: {one['title']}\n{one['goal']}"
        return cls(
            name=f"step {number}", goal=goal, check=f"step {number}", shown=app,
            writes=[f"{here}/app/*", f"{here}/text.md", f"{here}/gone.txt"],
            reads=[f"content/{name}.md" for name in one["guides"]] + [f"{here}/try.toml"],
        )

    def context(self) -> str:
        parts = []
        for path in self.reads:
            if _any(path, SECRET):
                raise JobError(f"{path} is never sent to a model")
            parts.append(f"=== FILE {path}\n{(SITE / path).read_text(encoding='utf-8-sig').rstrip()}\n=== END")
        parts += [f"=== FILE {path}\n{text.rstrip()}\n=== END" for path, text in self.shown.items()]
        return "\n\n".join(parts)

    def allow(self, path: str) -> str:
        """The path, when this job may write it."""
        pure = PurePosixPath(path)
        if pure.is_absolute() or ".." in pure.parts or "\\" in path or ":" in path:
            raise JobError(f"{path}: write a path inside the site")
        if _any(path, FIXED) or not _any(path, self.writes):
            raise JobError(f"{path}: this job writes only {', '.join(self.writes)}")
        return pure.as_posix()


def app_of(number: int) -> dict[str, str]:
    """The app after a step. A step holds only what it adds or changes, so the steps before it come first."""
    files: dict[str, str] = {}
    for one in range(1, number + 1):
        folder = SITE / f"tutorial/step{one:02}"
        gone = (folder / "gone.txt").read_text(encoding="utf-8").split() if (folder / "gone.txt").is_file() else []
        files = {path: text for path, text in files.items() if not any(path == g or path.startswith(g.rstrip("/") + "/") for g in gone)}
        for path in sorted((folder / "app").rglob("*")):
            if path.is_file():
                files[path.relative_to(folder / "app").as_posix()] = path.read_text(encoding="utf-8")
    return files


def _any(path: str, patterns: Sequence[str]) -> bool:
    return any(fnmatch(path, one) for one in patterns)
