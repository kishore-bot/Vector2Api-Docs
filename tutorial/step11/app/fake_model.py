"""A stand-in for a language model, so that this step works without a key and without a network.

It asks for the first tool that it is offered, and then names the titles that the tool gave."""

import json
import re
from http.server import BaseHTTPRequestHandler, HTTPServer


class Model(BaseHTTPRequestHandler):
    def do_POST(self) -> None:
        asked = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        last = asked["messages"][-1]
        if last["role"] == "tool" or not asked.get("tools"):
            titles = re.findall(r'"title":"([^"]+)"', str(last["content"]).replace("\\", ""))
            said = {"role": "assistant", "content": f"On your list: {', '.join(titles) or 'nothing'}."}
        else:
            tool = {"name": asked["tools"][0]["function"]["name"], "arguments": "{}"}
            said = {"role": "assistant", "content": None, "tool_calls": [{"id": "1", "type": "function", "function": tool}]}
        choice = {"index": 0, "message": said, "finish_reason": "tool_calls" if "tool_calls" in said else "stop"}
        body = json.dumps({
            "id": "1", "object": "chat.completion", "created": 0, "model": asked["model"], "choices": [choice],
            "usage": {"prompt_tokens": 10, "completion_tokens": 5, "total_tokens": 15},
        }).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *_: object) -> None:
        pass


HTTPServer(("127.0.0.1", 9000), Model).serve_forever()
