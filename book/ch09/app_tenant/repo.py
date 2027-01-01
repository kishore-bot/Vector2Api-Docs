from vector2 import repo
from vector2.db import add, db, find, get

from model import Note


@repo
class NoteRepo:
    @db
    def create(self, owner: str, text: str) -> Note:
        return add(Note(owner=owner, text=text))

    @db
    def all(self) -> list[Note]:
        return find(Note, order=Note.id, limit=100)

    @db
    def one(self, id: int) -> Note:
        return get(Note, id)
