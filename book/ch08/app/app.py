from dataclasses import dataclass
from typing import Annotated

from vector2 import App, Caller, MinLen, Range, Unavailable, VectorError, command, on_error, query, service, unit

from errors import OutOfStock
from repo import ItemRepo


class SupplierDown(Exception):
    pass


@dataclass
class NewItem:
    name: Annotated[str, MinLen(1)]
    left: Annotated[int, Range(min=0)]


@dataclass
class ItemOut:
    id: int
    name: str
    left: int


@service
class Faults:
    @on_error(SupplierDown)
    async def supplier(self, error: SupplierDown) -> VectorError:
        return Unavailable("the supplier does not answer, try again later")


@unit
class Items:
    repo: ItemRepo

    @command(path="/", allow="stock:write")
    async def add(self, new: NewItem) -> ItemOut:
        return await self.repo.create(new.name, new.left)

    @query(path="/{id}", public=True)
    async def one(self, id: int) -> ItemOut:
        return await self.repo.one(id)

    @command(path="/{id}/take", allow="stock:write", once=True, errors=[OutOfStock])
    async def take(self, id: int, count: Annotated[int, Range(min=1)] = 1) -> ItemOut:
        return await self.repo.take(id, count)

    @command(path="/{id}/order", allow="stock:write")
    async def order(self, id: int) -> str:
        raise SupplierDown("connection refused by 10.0.0.7")

    @query(path="/{id}/price", public=True)
    async def price(self, id: int) -> int:
        prices = {1: 30}
        return prices[id]


app = App(Items, provide=[Faults], tokens={"dev-token": Caller("shop", "ann", ("stock:write",))})
