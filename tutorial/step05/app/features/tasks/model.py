from typing import Annotated

from vector2.db import Index, Model, Ref, key


class Task(Model):
    id: int = key()
    title: str
    done: bool = False


class Comment(Model):
    id: int = key()
    task_id: Annotated[int, Ref(Task, on_delete="cascade"), Index()]
    text: str
