import asyncio
import time
from typing import Protocol

from vector2 import App, Feature, blocking, contract, cpu, on, query, service, together, unit


@contract
class Warehouse(Protocol):
    @query
    async def stock(self, item: int) -> int: ...


@contract
class Prices(Protocol):
    @query
    async def price(self, item: int) -> int: ...


@service
class SlowWarehouse(Warehouse):
    async def stock(self, item: int) -> int:
        await asyncio.sleep(1)  # stands for a call to another system
        return item * 2


@service
class SlowPrices(Prices):
    async def price(self, item: int) -> int:
        await asyncio.sleep(1)
        return item * 10


@unit
class Items:
    warehouse: Warehouse
    prices: Prices

    @query(public=True)
    async def one_by_one(self) -> list[int]:
        return [await self.warehouse.stock(3), await self.prices.price(3)]

    @query(public=True)
    async def both_at_once(self) -> list[int]:
        stock, price = await together(self.warehouse.stock(3), self.prices.price(3), seconds=2)
        return [stock, price]


@unit
class Work:
    @query(public=True)
    async def ping(self) -> str:
        return "pong"

    @query(public=True)
    async def wrong(self) -> str:
        time.sleep(1)  # waits and holds up everybody
        return "done"

    @on(blocking)
    def read_slow(self) -> str:
        time.sleep(1)
        return "done"

    @query(public=True)
    async def right(self) -> str:
        return await self.read_slow()

    @query(public=True)
    async def forever(self) -> str:
        await asyncio.sleep(60)
        return "never"


app = App(
    Feature(SlowWarehouse, name="warehouse"),
    Feature(SlowPrices, name="prices"),
    Feature(Items, name="shop"),
    Work,
)
