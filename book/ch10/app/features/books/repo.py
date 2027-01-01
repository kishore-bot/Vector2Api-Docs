from vector2 import repo
from vector2.db import add, db, get

from features.books.model import Book


@repo
class BookRepo:
    @db
    def create(self, title: str) -> Book:
        return add(Book(title=title))

    @db
    def one(self, id: int) -> Book:
        return get(Book, id)
