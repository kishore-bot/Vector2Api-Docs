from dataclasses import dataclass
from typing import Annotated

from vector2 import MaxLen, MinLen
from vector2.db import Model, key


@dataclass
class NewTask:
    title: Annotated[str, MinLen(1), MaxLen(200)]


@dataclass
class TaskRow:
    id: int
    title: str
    done: bool


@dataclass
class TaskPage:
    tasks: list[TaskRow]
    next: str | None


class Task(Model):
    id: int = key()
    title: str
    done: bool = False
