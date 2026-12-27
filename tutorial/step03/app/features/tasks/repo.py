from vector2 import repo
from vector2.db import add, db, find, get

from features.tasks.dto import TaskOut
from features.tasks.model import Task


@repo
class TaskRepo:
    @db
    def create(self, title: str) -> Task:
        return add(Task(title=title))

    @db
    def one(self, id: int) -> TaskOut:
        return get(Task, id, into=TaskOut)

    @db
    def all(self) -> list[TaskOut]:
        return find(Task, into=TaskOut, order=Task.id, limit=100)
