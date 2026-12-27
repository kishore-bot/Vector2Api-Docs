from dataclasses import dataclass
from typing import Annotated

from vector2 import MaxLen, MinLen


@dataclass
class NewTask:
    title: Annotated[str, MinLen(1), MaxLen(200)]


@dataclass
class TaskOut:
    id: int
    title: str
    done: bool


@dataclass
class TaskPage:
    tasks: list[TaskOut]
    next: str | None
