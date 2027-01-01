"""What other features may ask the books."""

from typing import Protocol

from vector2 import contract, query


@contract
class Catalog(Protocol):
    @query
    async def title(self, id: int) -> str: ...
