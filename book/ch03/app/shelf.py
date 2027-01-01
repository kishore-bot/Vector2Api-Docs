from dataclasses import dataclass

from vector2 import NotFound, service


@dataclass
class Book:
    id: int
    title: str
    author: str
    note: str = "bought in May, paid 30 euro"


@service
class Shelf:
    def __init__(self) -> None:
        self.books: dict[int, Book] = {}
        self.last = 0

    def add(self, title: str, author: str) -> Book:
        self.last += 1
        self.books[self.last] = Book(self.last, title, author)
        return self.books[self.last]

    def one(self, id: int) -> Book:
        if id not in self.books:
            raise NotFound(f"there is no book {id}")
        return self.books[id]

    def remove(self, id: int) -> None:
        self.one(id)
        del self.books[id]
