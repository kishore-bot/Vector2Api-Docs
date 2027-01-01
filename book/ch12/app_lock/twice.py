"""Two requests for the same report, almost at once."""

import os
import ssl
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.error import HTTPError
from urllib.request import Request, urlopen

BASE = os.environ.get("BASE", "https://127.0.0.1:8443")
TRUST_DEV = ssl._create_unverified_context()


def make(delay: float) -> str:
    time.sleep(delay)
    request = Request(f"{BASE}/reports/make", b"", {"Authorization": "Bearer ann-token"})
    try:
        answer = urlopen(request, context=TRUST_DEV)
        return f"{answer.status} {answer.read().decode()}"
    except HTTPError as error:
        return f"{error.code} {error.read().decode()}"


with ThreadPoolExecutor(2) as two:
    for line in two.map(make, [0.0, 0.2]):
        print(line)
