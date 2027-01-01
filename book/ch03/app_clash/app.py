from vector2 import App, Created, NoContent, command, query, unit

from dto import BookOut, NewBook
from shelf import Shelf


@unit
class Books:
    shelf: Shelf

    @query(path="/", public=True)
    async def all(self, author: str | None = None, limit: int = 20) -> list[BookOut]:
        found = [b for b in self.shelf.books.values() if author is None or b.author == author]
        return found[:limit]

    @query(path="/{id}", public=True)
    async def one(self, id: int) -> BookOut:
        return self.shelf.one(id)

    @query(path="/{id}", public=True)
    async def author(self, id: int) -> str:
        return self.shelf.one(id).author

    @command(path="/", public=True, success=Created("/books/{id}"))
    async def add(self, new: NewBook) -> BookOut:
        return self.shelf.add(new.title, new.author)

    @command(path="/{id}", method="PUT", public=True)
    async def change(self, id: int, new: NewBook) -> BookOut:
        book = self.shelf.one(id)
        book.title, book.author = new.title, new.author
        return book

    @command(path="/{id}", method="DELETE", public=True, success=NoContent())
    async def remove(self, id: int) -> None:
        self.shelf.remove(id)


@unit
class ReadingList:
    shelf: Shelf

    @query(public=True)
    def count(self) -> int:
        return len(self.shelf.books)


app = App(Books, ReadingList)
