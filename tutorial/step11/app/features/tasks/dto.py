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


@dataclass
class NewComment:
    text: Annotated[str, MinLen(1), MaxLen(1000)]


@dataclass
class CommentOut:
    id: int
    task_id: int
    text: str


@dataclass
class NewNote:
    text: Annotated[str, MinLen(1), MaxLen(500)]


@dataclass
class ChangeOut:
    user_id: str
    what: str


@dataclass
class NoticeOut:
    id: int
    text: str
