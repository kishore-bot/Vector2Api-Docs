from dataclasses import dataclass
from typing import Annotated

from vector2 import MaxLen, MinLen
from vector2.db import Children, Count, Index, Model, Ref, key


@dataclass
class NewTask:
    title: Annotated[str, MinLen(1), MaxLen(200)]


@dataclass
class NewComment:
    text: Annotated[str, MinLen(1), MaxLen(1000)]


@dataclass
class TaskRow:
    id: int
    title: str
    done: bool


@dataclass
class TaskPage:
    tasks: list[TaskRow]
    next: str | None


class Task(Model, tenant=True):
    id: int = key()
    tenant_id: str
    title: str
    done: bool = False


class Comment(Model, tenant=True):
    id: int = key()
    tenant_id: str
    task_id: Annotated[int, Ref(Task, on_delete="cascade"), Index()]
    text: str


class Change(Model, tenant=True):
    id: int = key()
    tenant_id: str
    task_id: Annotated[int, Ref(Task, on_delete="cascade"), Index()]
    user_id: str
    what: str


class Notice(Model, tenant=True):
    id: int = key()
    tenant_id: str
    text: str


@dataclass
class TaskFull:
    id: int
    title: str
    done: bool
    comments: Annotated[list[str], Children(Comment.task_id, only=Comment.text, limit=50)]
    comment_count: Annotated[int, Count(Comment.task_id)]
