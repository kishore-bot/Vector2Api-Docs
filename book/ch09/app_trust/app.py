from dataclasses import dataclass

from vector2 import App, Caller, command, query, unit

from repo import NoteRepo


@dataclass
class NewNote:
    owner: str
    text: str


@dataclass
class NoteOut:
    id: int
    owner: str
    text: str


@unit
class Notes:
    repo: NoteRepo

    @command(path="/", allow="notes:write")
    async def add(self, new: NewNote) -> NoteOut:
        return await self.repo.create(new.owner, new.text)

    @query(path="/", allow="notes:write")
    async def all(self) -> list[NoteOut]:
        return await self.repo.all()


app = App(Notes, tokens={"bob-token": Caller("acme", "bob", ("notes:write",))})
