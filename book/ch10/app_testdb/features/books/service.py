from vector2 import service

from features.books.api import Catalog
from features.books.repo import BookRepo


@service
class BookCatalog(Catalog):
    repo: BookRepo

    async def title(self, id: int) -> str:
        book = await self.repo.one(id)
        return book.title
