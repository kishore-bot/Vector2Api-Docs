"""Ann asks to cancel an order, sees what the agent wants to do, and says yes."""

import json
import os
import ssl
from urllib.request import Request, urlopen

BASE = os.environ.get("BASE", "https://127.0.0.1:8443")
TRUST_DEV = ssl._create_unverified_context()


def post(path: str, body: dict | None = None) -> dict:
    headers = {"Authorization": "Bearer ann-token"}
    data = b""
    if body:
        headers["Content-Type"] = "application/json"
        data = json.dumps(body).encode()
    return json.load(urlopen(Request(BASE + path, data, headers), context=TRUST_DEV))


asked = post("/help/ask", {"question": "Cancel order 7"})
waiting = asked["waiting"]
print("state:", asked["state"])
print("wants to call:", waiting["tool"], waiting["arguments"])

done = post(f"/help/approve?run={asked['run']}&approval={waiting['approval']}")
print("state:", done["state"])
print("answer:", done["text"])
