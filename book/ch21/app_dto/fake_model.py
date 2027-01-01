"""A stand-in for a language model. It picks a tool by a word in the question."""

import json
import re
from http.server import BaseHTTPRequestHandler, HTTPServer


class Model(BaseHTTPRequestHandler):
    def do_POST(self) -> None:
        asked = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        last = asked["messages"][-1]
        tools = [tool["function"]["name"] for tool in asked.get("tools", [])]
        question = next((m["content"] for m in reversed(asked["messages"]) if m["role"] == "user"), "")
        closing = "close" in question.lower()
        found = next((name for name in tools if name.endswith("close" if closing else "listed")), None)
        number = re.search(r"\d+", question)
        if last["role"] == "tool":
            text = str(last["content"]).replace("\\", "")
            subjects = re.findall(r'"subject":"([^"]+)"', text)
            word = "Closed" if '"state":"closed"' in text else "Found"
            said = {"role": "assistant", "content": f"{word}: {', '.join(subjects) or 'nothing'}."}
        elif found and (number or not closing):
            arguments = {"id": int(number[0])} if closing else {}
            call = {"name": found, "arguments": json.dumps(arguments)}
            said = {"role": "assistant", "content": None,
                    "tool_calls": [{"id": "1", "type": "function", "function": call}]}
        else:
            said = {"role": "assistant", "content": "I am not able to do that for you."}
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
