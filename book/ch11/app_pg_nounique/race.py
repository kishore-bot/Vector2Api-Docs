"""Ten people ask for the same slot at the same moment."""

import json
import os
import ssl
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from urllib.error import HTTPError
from urllib.request import Request, urlopen

BASE = os.environ.get("BASE", "https://127.0.0.1:8443")
TRUST_DEV = ssl._create_unverified_context()  # the dev certificate only
SLOT = {"room_id": 1, "day": "2027-03-15", "hour": 9, "email": "ann@example.com"}


def book(_: int) -> int:
    request = Request(f"{BASE}/bookings", json.dumps(SLOT).encode(), {
        "Content-Type": "application/json", "Authorization": "Bearer ann-token"})
    try:
        return urlopen(request, context=TRUST_DEV).status
    except HTTPError as error:
        return error.code


with ThreadPoolExecutor(10) as people:
    for status, count in sorted(Counter(people.map(book, range(10))).items()):
        print(f"{count} answers with {status}")
