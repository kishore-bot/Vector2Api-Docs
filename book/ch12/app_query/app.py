from vector2 import App, query, unit
from vector2.jobs import job

from log import Log


@unit
class Orders:
    log: Log

    @job
    async def pack(self, order: int) -> None:
        await self.log.write(f"packed {order}")

    @query(path="/{order}", public=True)
    async def place(self, order: int) -> str:
        return await self.pack.later(order)


app = App(Orders)
