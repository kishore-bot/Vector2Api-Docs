from dataclasses import dataclass, field
from datetime import date
from enum import Enum
from typing import Annotated, Literal

from vector2 import App, Email, Form, MaxLen, MaxSize, MinLen, Range, Types, Upload, command, query, unit


class Meal(Enum):
    MEAT = "meat"
    VEG = "veg"


@dataclass
class Guest:
    name: Annotated[str, MinLen(1), MaxLen(40)]
    age: Annotated[int, Range(min=16, max=120)]


@dataclass
class NewSignup:
    email: Email
    day: date
    meal: Meal
    guests: Annotated[list[Guest], MaxLen(3)] = field(default_factory=list)
    nick: str | None = None


@dataclass
class Signup:
    email: str
    day: date
    meal: Meal
    people: int


@dataclass
class Period:
    first: date
    last: date

    def __post_init__(self) -> None:
        if self.last < self.first:
            raise ValueError("last is before first")


@dataclass
class Photo:
    caption: Annotated[str, MaxLen(100)]
    picture: Annotated[Upload, MaxSize("10 KB"), Types("image/png", "image/jpeg")]


@dataclass
class Saved:
    caption: str
    bytes: int


@unit
class Signups:
    @command(path="/", public=True)
    async def add(self, new: NewSignup) -> Signup:
        return Signup(new.email, new.day, new.meal, 1 + len(new.guests))

    @command(public=True)
    async def open(self, period: Period) -> str:
        return f"open from {period.first} to {period.last}"

    @command(public=True)
    async def photo(self, new: Annotated[Photo, Form()]) -> Saved:
        data = await new.picture.read()
        return Saved(new.caption, len(data))

    @query(public=True)
    def size(self, shirt: Literal["s", "m", "l"] = "m") -> str:
        return shirt


app = App(Signups)
