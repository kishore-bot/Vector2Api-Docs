"""A client of the chat room: send two lines, print what comes back, then send something wrong."""

import asyncio
import os
import ssl

import websockets

BASE = os.environ.get("BASE", "https://127.0.0.1:8443").replace("https", "wss")


async def main() -> None:
    trust_dev = ssl._create_unverified_context()
    async with websockets.connect(f"{BASE}/chat/room?room=blue", ssl=trust_dev) as socket:
        for line in ('{"text":"hello"}', '{"text":"bye"}', '{"txt":"oops"}'):
            await socket.send(line)
            try:
                print(await socket.recv())
            except websockets.ConnectionClosed as closed:
                print(f"closed with {closed.rcvd.code}: {closed.rcvd.reason}")


asyncio.run(main())
