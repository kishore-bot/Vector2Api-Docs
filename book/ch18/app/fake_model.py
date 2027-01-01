"""A stand-in for a language model, so that the chapter works without a key and without a network.

It is not clever: it picks a tool by a word in the question and says which tools it was offered."""

import json
import re
from http.server import BaseHTTPRequestHandler, HTTPServer


class Model(BaseHTTPRequestHandler):
    def do_POST(self) -> None:
        asked = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        last = asked["messages"][-1]
        tools = {tool["function"]["name"]: tool for tool in asked.get("tools", [])}
        question = next((m["content"] for m in reversed(asked["messages"]) if m["role"] == "user"), "")
        wanted = "cancel" if "cancel" in question.lower() else "get"
        found = next((name for name in tools if name.endswith(wanted)), None)
        number = re.search(r"\d+", question)
        if last["role"] == "tool":
            state = re.search(r'"state":"([^"]+)"', str(last["content"]).replace("\\", ""))
            said = {"role": "assistant", "content": f"The order is {state[1] if state else 'unknown'}."}
        elif not tools:
            said = {"role": "assistant", "content": "One line: " + str(question)[-30:]}
        elif found and number:
            call = {"name": found, "arguments": json.dumps({"id": int(number[0])})}
            said = {"role": "assistant", "content": None,
                    "tool_calls": [{"id": "1", "type": "function", "function": call}]}
        else:
            offered = ", ".join(sorted(tools)) or "no tools"
            said = {"role": "assistant", "content": f"I cannot do that. I was offered: {offered}."}
        choice = {"index": 0, "message": said, "finish_reason": "tool_calls" if said.get("tool_calls") else "stop"}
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


HTTPServer(("127.0.0.1", 18643), Model).serve_forever()
