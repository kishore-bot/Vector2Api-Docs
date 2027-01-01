from vector2 import App, Caller, query, unit
from vector2.jobs import job

from log import LineOut, Log
from work import Checkout, Notices, Orders


@unit(path="/log")
class History:
    log: Log

    @query(path="/", public=True)
    async def all(self) -> list[LineOut]:
        return await self.log.lines()

    @job(every="1s", misfire="skip")
    async def tick(self) -> None:
        await self.log.write("tick")


app = App(Orders, Checkout, History, provide=[Notices], tokens={"ann-token": Caller("shop", "ann", ("parcels",))})
