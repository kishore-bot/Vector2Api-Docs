from dataclasses import dataclass

from vector2 import Send, command, event, service, unit
from vector2.events import listen
from vector2.jobs import BatchEnd, job, job_id, saga, step

from log import Log


@event(durable=True, key="order")
@dataclass
class Placed:
    order: int


@unit
class Orders:
    log: Log
    placed: Send[Placed]

    @job(retries=2, deadline="10s")
    async def pack(self, order: int) -> None:
        await self.log.write(f"packed {order}")

    @job(retries=1, deadline="10s")
    async def label(self, order: int) -> None:
        raise ConnectionError("the label printer does not answer")

    @job(retries=0)
    async def all_labels_done(self, result: BatchEnd) -> None:
        await self.log.write(f"batch: {result.done} done, {result.dead} dead of {result.total}")

    @command(path="/{order}", allow="parcels")
    async def place(self, order: int) -> int:
        await self.pack.later(order)
        await self.placed(Placed(order))
        return order

    @command(path="/{order}/labels", allow="parcels")
    async def labels(self, order: int) -> str:
        return await self.label.batch([(order,)], then=self.all_labels_done)


@service
class Notices:
    log: Log

    @listen(retries=2)
    async def tell(self, placed: Placed) -> None:
        await self.log.write(f"told the shop about {placed.order}")


@saga
@unit
class Checkout:
    log: Log

    @step(undo="release")
    async def reserve(self, order: int, card: str) -> str:
        await self.log.write(f"reserved stock for {order}")
        return f"R-{order}"

    async def release(self, reserve: str) -> None:
        await self.log.write(f"released {reserve}")

    @step(undo=None, retries=1)
    async def charge(self, order: int, card: str, reserve: str) -> None:
        if card == "empty":
            raise ValueError("card refused")
        await self.log.write(f"charged {order}")

    @command(allow="parcels")
    async def buy(self, order: int, card: str) -> str:
        return await self.reserve.start(order, card)
