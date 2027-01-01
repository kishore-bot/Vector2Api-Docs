"""What the background work did, in a table, so that a request can read it."""

from dataclasses import dataclass

from vector2 import repo
from vector2.db import add, db, find

from model import Line


@dataclass
class LineOut:
    text: str


@repo
class Log:
    @db
    def write(self, text: str) -> Line:
        return add(Line(text=text))

    @db
    def lines(self) -> list[LineOut]:
        return find(Line, into=LineOut, order=Line.id, limit=100)
