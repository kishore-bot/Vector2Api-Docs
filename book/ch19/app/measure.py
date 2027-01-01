"""Times one address in two ways: a new connection for each request, and one connection for all."""

import os
import ssl
import statistics
import time
from http.client import HTTPSConnection
from urllib.parse import urlsplit

BASE = os.environ.get("BASE", "https://127.0.0.1:8443")
TRUST_DEV = ssl._create_unverified_context()
HOST = urlsplit(BASE)


def connect() -> HTTPSConnection:
    return HTTPSConnection(HOST.hostname, HOST.port, context=TRUST_DEV)


def timed(connection: HTTPSConnection) -> float:
    start = time.perf_counter()
    connection.request("GET", "/poll")
    connection.getresponse().read()
    return (time.perf_counter() - start) * 1000


def new_each_time() -> float:
    connection = connect()
    try:
        return timed(connection)
    finally:
        connection.close()


first = new_each_time()
fresh = [new_each_time() for _ in range(200)]
one = connect()
timed(one)  # the handshake is not counted below
kept = [timed(one) for _ in range(200)]
print(f"very first request: about {first:.0f} ms")
print(f"a new connection each time, middle of 200: about {statistics.median(fresh):.1f} ms")
print(f"one connection kept, middle of 200: about {statistics.median(kept):.1f} ms")
