"""Everything without a key and without NVIDIA: a small server on this computer plays the service."""

import http.client
import json
import threading
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

import pytest
from langgraph.checkpoint.memory import InMemorySaver

from vecto.graph import CUT, NOTHING, build
from vecto.guides import Guides, words
from vecto.model import model
from vecto.names import block, unknown
from vecto.server import fault, server, stream
from vecto.settings import Settings, SettingsError, read

KEY = "nvapi-" + "t" * 60  # not a real key


def section(title, name, body):
    return {"title": title, "section": name, "body": body, "url": f"{title.lower()}.html#{name.lower()}"}


GUIDES = Guides(
    [
        section("Handlers", "Reads", "from vector2 import query, unit\n`@query` answers a GET route."),
        section("Database", "Children", "from vector2.db import Model, db, load\n`load` reads a row with its children."),
        section("Database", "Pages", "page gives rows in pages from the database"),
        section("Database", "Cache", "the database cache keeps rows"),
        section("Empty", "None", "  "),
    ]
)
GOOD = "Use a unit.\n```python\nfrom vector2 import query, unit\n```"
BAD = "Use this.\n```python\nfrom vector2.magic import wizard\n```"


@contextmanager
def nvidia(*answers):
    """A service like NVIDIA's. Keeps what it was asked."""
    asked, left = [], list(answers)

    class Service(BaseHTTPRequestHandler):
        def do_POST(self):
            asked.append((self.path, self.headers["Authorization"], json.loads(self.rfile.read(int(self.headers["Content-Length"])))))
            text = left.pop(0)
            body = json.dumps(
                {"id": "1", "object": "chat.completion", "model": "m", "created": 1, "usage": {"prompt_tokens": 1, "completion_tokens": 1, "total_tokens": 2},
                 "choices": [{"index": 0, "finish_reason": "stop", "message": {"role": "assistant", "content": text}}]}
            ).encode()  # fmt: skip
            self.send_response(200 if text else 401)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *_):
            pass

    service = HTTPServer(("127.0.0.1", 0), Service)
    threading.Thread(target=service.serve_forever, daemon=True).start()
    settings = Settings(__import__("pydantic").SecretStr(KEY), "nvidia/nemotron-3-ultra-550b-a55b", 1, 0.95, 16384, True, False, 0)
    try:
        yield model(settings, thinking=True, base_url=f"http://127.0.0.1:{service.server_port}/v1"), asked
    finally:
        service.shutdown()
        service.server_close()


def test_the_model_gets_our_settings_and_the_guides():
    with nvidia(GOOD) as (llm, asked):
        talk = build(llm, GUIDES).invoke({"question": "How do I read a row with its children?", "code": "x = 1"})
    path, authorization, body = asked[0]
    assert path == "/v1/chat/completions" and authorization == f"Bearer {KEY}"
    assert body["model"] == "nvidia/nemotron-3-ultra-550b-a55b"
    assert (body["temperature"], body["top_p"], body["max_tokens"]) == (1, 0.95, 16384)
    assert body["chat_template_kwargs"] == {"enable_thinking": True}
    assert "`load` reads a row" in body["messages"][0]["content"] and "x = 1" in body["messages"][-1]["content"]
    assert talk["answer"] == GOOD and talk["guides"][0]["section"] == "Children"


def test_a_made_up_name_is_asked_again_once_and_then_named():
    with nvidia(BAD, GOOD) as (llm, asked):
        assert build(llm, GUIDES).invoke({"question": "query route"})["answer"] == GOOD
    assert "vector2.magic, wizard" in asked[1][2]["messages"][-1]["content"]
    with nvidia(BAD, BAD) as (llm, asked):
        said = build(llm, GUIDES).invoke({"question": "query route"})["answer"]
    assert len(asked) == 2 and "Not checked: vector2.magic, wizard" in said


def test_nothing_found_costs_no_call():
    with nvidia() as (llm, asked):
        assert build(llm, GUIDES).invoke({"question": "chocolate cake recipe"})["answer"] == NOTHING
    assert asked == []


def test_the_terminal_remembers_the_question_before():
    with nvidia(GOOD, GOOD) as (llm, asked):
        graph, thread = build(llm, GUIDES, InMemorySaver()), {"configurable": {"thread_id": "a"}}
        graph.invoke({"question": "How do I load children?"}, thread)
        second = graph.invoke({"question": "And with more?"}, thread)
        assert graph.invoke({"question": "best pizza dough"}, thread)["answer"] == NOTHING
    assert len(asked) == 2, "the last question costs no call"
    assert second["guides"][0]["section"] == "Children"
    assert [m["role"] for m in asked[1][2]["messages"]] == ["system", "user", "assistant", "user"]


def test_an_empty_answer_says_what_to_do():
    with nvidia(" ") as (llm, _):
        assert build(llm, GUIDES).invoke({"question": "query route"})["answer"] == CUT


def test_search():
    assert [one["section"] for one in GUIDES.find("database rows")].count("Children") <= 1
    assert len(GUIDES.find("database rows pages cache children")) == 2, "at most two of one page"
    assert GUIDES.find("what is this") == []
    assert words("module_call handlers") == ["module_call", "module", "call", "handler"]


def test_names():
    assert unknown(GOOD, GUIDES.text) == []
    assert unknown("```py\nfrom vector2.db import (\n  Model,  # a table\n  loadx as l,\n)\nimport vector2.nope\n```", GUIDES.text) == ["loadx", "vector2.nope"]
    assert unknown("Text about vector2.magic", GUIDES.text) == []
    assert block(GOOD) == ("Use a unit.", "python", "from vector2 import query, unit")
    assert block("Only text") == ("Only text", "text", "")


@pytest.mark.parametrize("text, wish", [("", "Put your key"), ("NVIDIA_API_KEY=nvapi-XX--X", "not a complete key"), (f"NVIDIA_API_KEY={KEY}\nPORT=x", "number")])
def test_a_wrong_key_is_never_shown(tmp_path, monkeypatch, text, wish):
    monkeypatch.delenv("NVIDIA_API_KEY", raising=False)
    (tmp_path / ".env").write_text(text)
    with pytest.raises(SettingsError, match=wish) as error:
        read(tmp_path / ".env")
    assert "XX--X" not in str(error.value) and KEY not in str(error.value)


def test_settings_hide_the_key(tmp_path, monkeypatch):
    monkeypatch.delenv("NVIDIA_API_KEY", raising=False)
    (tmp_path / ".env").write_text(f'\ufeff# note\nNVIDIA_API_KEY="{KEY}"\nTHINKING=false\n', encoding="utf-8")
    settings = read(tmp_path / ".env")
    assert settings.key.get_secret_value() == KEY and not settings.thinking
    assert KEY not in repr(settings)


class Graph:
    def __init__(self, wrong=None):
        self.wrong = wrong

    def invoke(self, talk):
        if self.wrong:
            raise RuntimeError(f"secret {KEY}")
        return {"answer": GOOD, "guides": GUIDES.find(talk["question"])}


@contextmanager
def web(graph):
    serving = server(graph, 0)
    threading.Thread(target=serving.serve_forever, daemon=True).start()

    def ask(content='{"question":"query route"}', **headers):
        line = http.client.HTTPConnection("127.0.0.1", serving.server_port, timeout=5)
        body = json.dumps({"messages": [{"role": "user", "content": content}]})
        line.request("POST", "/v1/chat/completions", body, {"Content-Type": "application/json"} | headers)
        answer = line.getresponse()
        return answer.status, json.loads(answer.read())

    try:
        yield ask
    finally:
        serving.shutdown()
        serving.server_close()


def test_the_website_gets_text_code_and_guides():
    with web(Graph()) as ask:
        status, data = ask()
        said = json.loads(data["choices"][0]["message"]["content"])
        assert status == 200 and said["answer"] == "Use a unit." and said["language"] == "python"
        assert said["guides"][0] == {"title": "Handlers", "section": "Reads", "url": "handlers.html#reads"}
        assert ask("no json")[0] == 400


def test_other_websites_cannot_spend_the_quota():
    with web(Graph()) as ask:
        assert ask(Origin="https://evil.example")[0] == 403
        assert ask(Host="evil.example")[0] == 403
        assert ask(**{"Content-Type": "text/plain"})[0] == 403


def test_an_error_of_the_service_stays_inside(capsys):
    with web(Graph(wrong=True)) as ask:
        status, data = ask()
    assert status == 502 and KEY not in json.dumps(data) and KEY not in capsys.readouterr().out


def test_a_stream_shows_each_stage_and_then_the_whole_answer():
    made_up = GOOD.replace("import query", "import magic")
    with nvidia(made_up, GOOD) as (llm, _):
        told = list(stream(build(llm, GUIDES), {"question": "query route", "code": "", "history": []}))
    stages = [one["vecto"]["stage"] for one in told if "stage" in one.get("vecto", {})]
    assert stages == ["search", "think", "check", "again", "check"]
    assert told[1]["vecto"]["guides"][0]["url"] == "handlers.html#reads"
    after = told.index({"vecto": {"stage": "again"}})
    text = "".join(one["choices"][0]["delta"]["content"] for one in told[after:] if "choices" in one)
    assert text == GOOD and told[-1] == {"vecto": {"answer": GOOD}}


def test_a_stream_without_a_guide_costs_no_call():
    with nvidia() as (llm, asked):
        told = list(stream(build(llm, GUIDES), {"question": "best pizza dough", "code": "", "history": []}))
    assert told[-1] == {"vecto": {"answer": NOTHING}} and not asked


def test_a_fault_in_a_stream_is_told_in_our_words(capsys):
    told = list(stream(Graph(wrong=True), {"question": "x"}, "some/model"))
    assert "did not answer" in told[-1]["vecto"]["error"]
    assert KEY not in json.dumps(told) and KEY not in capsys.readouterr().out


def test_faults_say_what_to_do():
    assert "NVIDIA_MODEL=" in fault(Exception("[404] Not Found"), "a/b") and "a/b" in fault(Exception("[404]"), "a/b")
    assert "NVIDIA_API_KEY" in fault(Exception("[401] Unauthorized"))
    assert "limit" in fault(Exception("[429] Too Many Requests"))
    assert "in time" in fault(TimeoutError())


def test_the_stream_over_http_and_the_questions_before():
    seen = []

    class Remembers(Graph):
        def stream(self, talk, **_):
            seen.append(talk["history"])
            yield "updates", {"nothing": {"answer": "hello"}}

    serving = server(Remembers(), 0)
    threading.Thread(target=serving.serve_forever, daemon=True).start()
    try:
        old = [{"question": str(n), "answer": "a" * 9000} for n in range(5)]
        content = json.dumps({"question": "and now?", "history": old})
        line = http.client.HTTPConnection("127.0.0.1", serving.server_port, timeout=5)
        body = json.dumps({"stream": True, "messages": [{"role": "user", "content": content}]})
        line.request("POST", "/v1/chat/completions", body, {"Content-Type": "application/json"})
        answer = line.getresponse()
        assert answer.getheader("Content-Type").startswith("text/event-stream")
        lines = [one for one in answer.read().decode().split("\n\n") if one]
    finally:
        serving.shutdown()
        serving.server_close()
    assert json.loads(lines[-2][6:]) == {"vecto": {"answer": "hello"}} and lines[-1] == "data: [DONE]"
    assert [m.content for m in seen[0][::2]] == ["2", "3", "4"], "the last three"
    assert all(len(m.content) <= 4000 for m in seen[0])


def test_the_example_file_holds_no_key():
    """It is in Git. A key belongs into .env."""
    text = (Path(__file__).parent.parent / ".env.example").read_text(encoding="utf-8")
    assert "NVIDIA_API_KEY=\n" in text and "nvapi-" not in text
