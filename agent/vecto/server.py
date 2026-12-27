"""The agent for the website, in the OpenAI format. Only for this computer.

With `"stream": true` the answer comes while it is written. Beside the usual pieces of text there is a field `vecto`
that says what the agent does right now, so that a reader does not look at an empty page."""

import json
import threading
import time
from collections.abc import Iterator
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from langchain_core.messages import AIMessage, AnyMessage, HumanMessage

from .names import block

MOST_BYTES = 256 * 1024
AT_ONCE = 2
LOCAL = ("127.0.0.1", "localhost")
TURNS, MOST_OLD = 3, 4000
SIGN_OF_LIFE = 5  # seconds between two of them while the model thinks


def server(graph, port: int, model: str = "") -> ThreadingHTTPServer:
    places = threading.BoundedSemaphore(AT_ONCE)

    class Handler(BaseHTTPRequestHandler):
        def do_POST(self) -> None:
            # A web page of somebody else must not spend the quota of the key: a browser
            # always sends Origin with such a call, and our own docs server never does.
            host = (self.headers.get("Host") or "").rsplit(":", 1)[0]
            json_body = (self.headers.get("Content-Type") or "").split(";")[0] == "application/json"
            if host not in LOCAL or self.headers.get("Origin") or not json_body:
                return self._say(403, _error("Only the docs server of this computer may ask."))
            if self.path != "/v1/chat/completions":
                return self._say(404, _error("There is nothing here."))
            length = self.headers.get("Content-Length") or ""
            if not length.isdigit() or int(length) > MOST_BYTES:
                return self._say(413, _error("The question is too long."))
            try:
                body = json.loads(self.rfile.read(int(length)))
                asked = json.loads(body["messages"][-1]["content"])
                talk = {
                    "question": str(asked["question"]),
                    "code": str(asked.get("editor") or ""),
                    "history": _history(asked.get("history") or []),
                }
            except (ValueError, KeyError, IndexError, TypeError, AttributeError):
                return self._say(400, _error("Send the question of the website."))
            if not places.acquire(blocking=False):
                return self._say(429, _error("Vecto is answering two questions already. Wait for one of them."))
            try:
                if body.get("stream") is True:
                    self._stream(talk)
                else:
                    self._answer(talk)
            finally:
                places.release()

        def _answer(self, talk: dict) -> None:
            try:
                reply = _reply(graph.invoke(talk))
            except Exception as wrong:  # noqa: BLE001 - the text of the service can hold private data
                return self._say(502, _error(fault(wrong, model)))
            self._say(200, reply)

        def _stream(self, talk: dict) -> None:
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Connection", "close")
            self.end_headers()
            told = stream(graph, talk, model)
            try:
                for piece in told:
                    self.wfile.write(f"data: {json.dumps(piece)}\n\n".encode())
                    self.wfile.flush()
                self.wfile.write(b"data: [DONE]\n\n")
            except OSError:
                """The reader pressed Stop or went away."""
            finally:
                # Ends the call to the model too: nobody reads its answer any more.
                told.close()

        def _say(self, status: int, data: dict) -> None:
            body = json.dumps(data).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Connection", "close")
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *_: object) -> None:
            """Questions are not written into a log."""

    return ThreadingHTTPServer(("127.0.0.1", port), Handler)


def stream(graph, talk: dict, model: str = "") -> Iterator[dict]:
    """What the graph does, piece by piece. A fault is a piece too: the answer has begun, so no status can say it."""
    yield {"vecto": {"stage": "search"}}
    try:
        yield from _pieces(graph.stream(talk, stream_mode=["messages", "updates"]))
    except Exception as wrong:  # noqa: BLE001 - see fault()
        yield {"vecto": {"error": fault(wrong, model)}}


def _pieces(parts) -> Iterator[dict]:
    alive = time.monotonic()
    for kind, part in parts:
        if kind == "messages":
            piece, about = part
            if about["langgraph_node"] != "answer":
                continue
            if piece.text:
                yield {"choices": [{"index": 0, "delta": {"content": piece.text}, "finish_reason": None}]}
            elif time.monotonic() - alive > SIGN_OF_LIFE:
                # It thinks: the thoughts are not shown, only that they go on.
                yield {"vecto": {"stage": "think"}}
            else:
                continue
            alive = time.monotonic()
        elif "search" in part:
            yield {"vecto": {"stage": "think", "guides": _links(part["search"])}}
        elif "answer" in part:
            yield {"vecto": {"stage": "check"}}
        elif part.get("check", {}).get("unknown"):
            yield {"vecto": {"stage": "again"}}
        elif done := part.get("finish") or part.get("nothing"):
            # The whole text: the check may have added a line to it.
            yield {"vecto": {"answer": done["answer"]}}


def fault(wrong: Exception, model: str = "") -> str:
    """Our own words for a fault of the service. Its own text can hold the question or the key, so it is never passed on."""
    print(f"the model did not answer: {type(wrong).__name__}")
    text = str(wrong)
    if "[404]" in text:
        return f"NVIDIA does not offer the model {model} to your key. Put another one after NVIDIA_MODEL= in agent/.env and start the agent again."
    if "[401]" in text or "[403]" in text:
        return "NVIDIA refused the key. Check NVIDIA_API_KEY in agent/.env, or make a new key at build.nvidia.com."
    if "[429]" in text:
        return "The limit of your NVIDIA key is reached. Wait a minute and ask again."
    if isinstance(wrong, OSError):  # no network, a cut line, a time limit
        return "NVIDIA did not answer in time. Ask again in a moment."
    return "The model did not answer. Ask again in a moment."


def _history(turns: list) -> list[AnyMessage]:
    messages: list[AnyMessage] = []
    for turn in turns[-TURNS:]:
        messages += [HumanMessage(str(turn["question"])[:MOST_OLD]), AIMessage(str(turn["answer"])[:MOST_OLD])]
    return messages


def _error(message: str) -> dict:
    return {"error": {"message": message}}


def _links(talk: dict) -> list[dict]:
    return [{key: one[key] for key in ("title", "section", "url")} for one in talk.get("guides", [])]


def _reply(talk: dict) -> dict:
    text, language, code = block(talk["answer"])
    content = json.dumps({"answer": text, "language": language, "code": code, "guides": _links(talk)})
    return {"choices": [{"finish_reason": "stop", "message": {"role": "assistant", "content": content}}]}
