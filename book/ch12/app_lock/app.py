import asyncio

from vector2 import App, Caller, command, unit
from vector2.locks import Locks


@unit
class Reports:
    locks: Locks

    @command(path="/make", allow="reports")
    async def make(self) -> int:
        async with self.locks.hold("monthly-report", seconds=30, wait=1) as held:
            await asyncio.sleep(3)  # the long work
            return held.fence


app = App(Reports, tokens={"ann-token": Caller("shop", "ann", ("reports",))})
