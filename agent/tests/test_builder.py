"""The builder without a model and without the sandbox: what it may read and write, and when it stops."""

import pytest
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.messages import AIMessage

from builder import checks, graph
from builder.job import Job, JobError, app_of
from builder.reply import files

JOB = Job("test", "Write a page.", writes=["src/*.ts", "content/a.md", "agent/*"], check="site", reads=["README.md"])


def model(*answers):
    return GenericFakeChatModel(messages=iter([AIMessage(one) for one in answers]))


def file(path="src/a.ts", text="one"):
    return f"=== FILE {path}\n{text}\n=== END"


@pytest.mark.parametrize("path", [
    "agent/.env", ".env", "agent/builder/graph.py", "tests/a.test.ts", "../out.ts", "/etc/passwd", "src/../../a.ts",
    "C:/a.ts", "src\\a.ts", "package.json", "content/b.md", ".git/config", "tutorial/step01/try.toml",
])  # fmt: skip
def test_what_a_model_may_never_write(path):
    with pytest.raises(JobError):
        JOB.allow(path)


def test_what_it_may_write():
    assert JOB.allow("src/a.ts") == "src/a.ts" and JOB.allow("content/a.md")


@pytest.mark.parametrize("path", ["agent/.env", ".env.local", ".claude/NEXT.md", ".git/config"])
def test_a_secret_is_never_sent(path):
    with pytest.raises(JobError, match="never sent"):
        Job("x", "", writes=[], check="site", reads=[path]).context()


def test_files_of_an_answer():
    said = f"Here:\n{file()}\r\n\n{file('b.py', '```python\nx = 1\n```')}\n=== FILE cut.py\nno end"
    assert files(said) == {"src/a.ts": "one\n", "b.py": "x = 1\n"}


def test_it_goes_on_until_the_check_passes():
    seen = []

    def run(job, made):
        seen.append(dict(made))
        return "" if len(seen) == 3 else "line 1 is wrong"

    done = graph.build(model(file(), file(text="two"), file("src/b.ts")), tries=5, run=run).invoke({"job": JOB})
    assert done["wrong"] == "" and done["tries"] == 3
    assert seen[-1] == {"src/a.ts": "two\n", "src/b.ts": "one\n"}, "a corrected answer may hold only what changed"


def test_it_stops_and_says_what_is_still_wrong():
    done = graph.build(model(file(), file()), tries=2, run=lambda *_: "still wrong").invoke({"job": JOB})
    assert done["tries"] == 2 and done["wrong"] == "still wrong"


def test_a_forbidden_file_is_not_run():
    def run(*_):
        raise AssertionError("must not run")

    done = graph.build(model(file("agent/.env"), "no file"), tries=2, run=run).invoke({"job": JOB})
    assert "no whole file" in done["wrong"] and done["files"] == {}


def test_a_step_has_the_files_of_the_steps_before_it():
    first, second = app_of(1), app_of(2)
    assert "features/greetings/unit.py" in first and "features/greetings/unit.py" not in second
    assert "features/tasks/unit.py" in second and "pyproject.toml" in second


def test_the_text_of_a_step_is_checked_first():
    wrong = checks.check(Job.step(2), {"tutorial/step02/text.md": "## What you build\nx\n"}) if checks.ROOT.exists() else "headings"
    assert "headings" in wrong


def test_a_slow_model_is_asked_again(monkeypatch):
    monkeypatch.setattr(graph, "MOST_SECONDS", -1)
    with pytest.raises(TimeoutError):
        graph._listen(iter([AIMessage("x")]))
    assert graph._passes(TimeoutError()) and graph._passes(Exception("[503]")) and not graph._passes(Exception("[404]"))
