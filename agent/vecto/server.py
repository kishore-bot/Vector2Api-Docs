"""The agent for the website, in the OpenAI format. Only for this computer."""

import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from .names import block

MOST_BYTES = 256 * 1024
AT_ONCE = 2
LOCAL = ("127.0.0.1", "localhost")


def server(graph, port: int) -> ThreadingHTTPServer:
    places = threading.BoundedSemaphore(AT_ONCE)

    class Handler(BaseHTTPRequestHandler):
        def do_POST(self) -> None:
            # A web page of somebody else must not spend the quota of the key: a browser
            # always sends Origin with such a call, and our own docs server never does.
            host = (self.headers.get("Host") or "").rsplit(":", 1)[0]
            json_body = (self.headers.get("Content-Type") or "").split(";")[0] == "application/json"
            if host not in LOCAL or self.headers.get("Origin") or not json_body:
                return self._say(403, {"error": "Only the docs server of this computer may ask."})
            if self.path != "/v1/chat/completions":
                return self._say(404, {"error": "There is nothing here."})
            length = self.headers.get("Content-Length") or ""
            if not length.isdigit() or int(length) > MOST_BYTES:
                return self._say(413, {"error": "The question is too long."})
            try:
                asked = json.loads(json.loads(self.rfile.read(int(length)))["messages"][-1]["content"])
                talk = {"question": str(asked["question"]), "code": str(asked.get("editor") or "")}
            except (ValueError, KeyError, IndexError, TypeError):
                return self._say(400, {"error": "Send the question of the website."})
            if not places.acquire(blocking=False):
                return self._say(429, {"error": "Two questions are being answered. Wait a moment."})
            try:
                self._say(200, _reply(graph.invoke(talk)))
            except Exception as wrong:  # noqa: BLE001 - the text of the service can hold private data
                print(f"the model did not answer: {type(wrong).__name__}")
                self._say(502, {"error": "The model did not answer."})
            finally:
                places.release()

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


def _reply(talk: dict) -> dict:
    text, language, code = block(talk["answer"])
    guides = [{key: one[key] for key in ("title", "section", "url")} for one in talk.get("guides", [])]
    content = json.dumps({"answer": text, "language": language, "code": code, "guides": guides})
    return {"choices": [{"finish_reason": "stop", "message": {"role": "assistant", "content": content}}]}
