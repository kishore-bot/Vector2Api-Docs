from dataclasses import dataclass

from vector2 import command, query, unit


@dataclass
class Order:
    id: int
    state: str


@unit
class Orders:
    @query(path="/{id}", allow="orders:read")
    async def get(self, id: int) -> Order:
        """One order of the shop, by its number."""
        return Order(id, "on its way")

    @command(path="/{id}/cancel", allow="orders:write")
    async def cancel(self, id: int) -> Order:
        """Cancels an order."""
        return Order(id, "cancelled")
