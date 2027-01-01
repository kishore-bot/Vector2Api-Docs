from dataclasses import dataclass

from vector2 import App, command, unit


@dataclass
class NewMember:
    name: str
    nick: str | None


@unit
class Members:
    @command(path="/", public=True)
    async def add(self, new: NewMember) -> str:
        return new.nick or new.name


app = App(Members)
