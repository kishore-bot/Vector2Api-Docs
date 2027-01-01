from dataclasses import dataclass

from vector2 import App, Caller, command, query, unit

from access import NoteCan, access
from repo import NoteRepo


@dataclass
class NewNote:
    text: str


@dataclass
class NoteOut:
    id: int
    owner: str
    text: str


@unit
class Notes:
    repo: NoteRepo

    @command(path="/", allow=NoteCan.WRITE)
    async def add(self, new: NewNote, caller: Caller) -> NoteOut:
        return await self.repo.create(caller.user_id, new.text)

    @query(path="/mine", allow=NoteCan.MINE)
    async def mine(self) -> list[NoteOut]:
        return await self.repo.all()

    @query(path="/", allow=NoteCan.ALL)
    async def everything(self) -> list[NoteOut]:
        return await self.repo.all()

    @query(path="/{id}", allow=NoteCan.MINE)
    async def one(self, id: int) -> NoteOut:
        return await self.repo.one(id)


app = App(
    Notes,
    provide=[access],
    tokens={
        "ann-token": Caller("acme", "ann", ("member",)),
        "bob-token": Caller("acme", "bob", ("member",)),
        "lea-token": Caller("acme", "lea", ("lead",)),
        "eve-token": Caller("globex", "eve", ("lead",)),
    },
)
