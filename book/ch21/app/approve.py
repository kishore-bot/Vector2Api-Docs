"""Sam asks the helper to close a ticket, and says yes to the call that it wants to make."""

import json
import os
import ssl
from urllib.request import Request, urlopen

BASE = os.environ.get("BASE", "https://127.0.0.1:8443")
TRUST_DEV = ssl._create_unverified_context()


def post(path: str, body: dict | None = None) -> dict:
    headers = {"Authorization": "Bearer sam-token"}
    data = b""
    if body:
        headers["Content-Type"] = "application/json"
        data = json.dumps(body).encode()
    return json.load(urlopen(Request(BASE + path, data, headers), context=TRUST_DEV))


asked = post("/helper/ask", {"question": "Close ticket 1"})
waiting = asked["waiting"]
print("state:", asked["state"], "- wants to call", waiting["tool"], waiting["arguments"])
done = post(f"/helper/approve?run={asked['run']}&approval={waiting['approval']}")
print("state:", done["state"], "-", done["text"])
