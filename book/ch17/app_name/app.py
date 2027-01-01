from dataclasses import dataclass

from vector2 import App, Caller, command, query, unit


@dataclass
class Order:
    id: int
    state: str


@unit
class Orders:
    @query(path="/{id}", allow="orders")
    async def get(self, id: int) -> Order:
        """One order of the shop, by its number."""
        return Order(id, "open")

    @command(path="/{id}/cancel", allow="orders")
    async def cancel(self, id: int) -> Order:
        """Cancels an order."""
        return Order(id, "cancelled")


app = App(Orders, tokens={"ann-token": Caller("shop", "ann", ("orders",))})
