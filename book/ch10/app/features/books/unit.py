from vector2 import Created, command, unit

from features.books.dto import BookOut, NewBook
from features.books.repo import BookRepo


@unit
class Books:
    repo: BookRepo

    @command(path="/", allow="books:write", success=Created("/books/{id}"))
    async def add(self, new: NewBook) -> BookOut:
        return await self.repo.create(new.title)
