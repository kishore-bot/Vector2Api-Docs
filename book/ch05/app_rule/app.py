from dataclasses import dataclass
from typing import Annotated

from vector2 import App, MinLen, command, unit


@dataclass
class NewSignup:
    age: Annotated[int, MinLen(2)]


@unit
class Signups:
    @command(path="/", public=True)
    async def add(self, new: NewSignup) -> str:
        return "ok"


app = App(Signups)
