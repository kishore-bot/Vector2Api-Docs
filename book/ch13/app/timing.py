"""How long do requests take, alone and beside each other?"""

import os
import ssl
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.error import HTTPError
from urllib.request import urlopen

BASE = os.environ.get("BASE", "https://127.0.0.1:8443")
TRUST_DEV = ssl._create_unverified_context()


def call(path: str) -> tuple[int, float]:
    start = time.perf_counter()
    try:
        status = urlopen(BASE + path, context=TRUST_DEV).status
    except HTTPError as error:
        status = error.code
    return status, time.perf_counter() - start


def report(name: str, answer: tuple[int, float]) -> None:
    status, seconds = answer
    print(f"{name}: {status} after about {seconds:.0f} s" if seconds >= 0.5 else f"{name}: {status} at once")


if sys.argv[1] == "together":
    report("one by one", call("/items/one-by-one"))
    report("at once", call("/items/both-at-once"))
elif sys.argv[1] == "beside":
    for slow in ("/work/wrong", "/work/right"):
        with ThreadPoolExecutor(2) as pool:
            busy = pool.submit(call, slow)
            time.sleep(0.2)
            report(f"ping while {slow} runs", call("/work/ping"))
            busy.result()
else:
    with ThreadPoolExecutor(30) as pool:
        answers = list(pool.map(lambda _: call("/work/right"), range(30)))
    for status in sorted({status for status, _ in answers}):
        print(f"{sum(1 for s, _ in answers if s == status)} answers with {status}")
