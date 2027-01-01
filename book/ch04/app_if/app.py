from dataclasses import dataclass

from vector2 import App, command, query, repo, unit
from vector2.db import Model, add, db, get, key


class Note(Model):
    id: int = key()
    text: str


@dataclass
class NewNote:
    text: str


@dataclass
class NoteOut:
    id: int
    text: str


@repo
class NoteRepo:
    @db
    def create(self, text: str) -> Note:
        if text:
            return add(Note(text=text))
        return add(Note(text="empty"))

    @db
    def one(self, id: int) -> NoteOut:
        return get(Note, id, into=NoteOut)


@unit
class Notes:
    repo: NoteRepo

    @command(path="/", public=True)
    async def add(self, new: NewNote) -> NoteOut:
        return await self.repo.create(new.text)

    @query(path="/{id}", public=True)
    async def one(self, id: int) -> NoteOut:
        return await self.repo.one(id)

    @query(path="/{id}/loud", public=True)
    async def loud(self, id: int) -> NoteOut:
        note = await self.repo.one(id)
        return NoteOut(note.id, note.text.upper())


app = App(Notes)
