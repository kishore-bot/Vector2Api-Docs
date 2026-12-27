from typing import Annotated

from vector2.db import Index, Model, Ref, key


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
