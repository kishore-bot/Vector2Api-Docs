from dataclasses import dataclass
from typing import Annotated

from vector2 import App, Caller, Download, File, Form, MaxSize, Pattern, Text, Upload, command, query, unit
from vector2.storage import FileRef, Storage


@dataclass
class NewNote:
    name: Annotated[str, Pattern(r"[a-z0-9-]{1,40}\.txt")]
    file: Annotated[Upload, MaxSize("100 KB")]


@unit
class Notes:
    files: Storage

    @command(path="/", allow="notes")
    async def add(self, new: Annotated[NewNote, Form()]) -> str:
        ref = await new.file.save(self.files, f"notes/{new.name}")
        return ref.path

    @query(path="/", allow="notes")
    async def names(self) -> list[str]:
        return [one.path for one in await self.files.list_files("notes")]

    @query(path="/{name}", allow="notes")
    async def read(self, name: str) -> Download:
        return Download(FileRef(f"notes/{name}"), storage=self.files)


@unit
class Docs:
    @query(path="/export", public=True)
    async def export(self) -> File:
        return File.of(b"id,name\n1,ann\n", "people.csv")

    @query(path="/{name}", public=True)
    async def manual(self, name: str) -> File:
        return File.at("manuals", name)


app = App(
    Notes,
    Docs,
    tokens={"ann-token": Caller("acme", "ann", ("notes",)), "eve-token": Caller("globex", "eve", ("notes",))},
)
