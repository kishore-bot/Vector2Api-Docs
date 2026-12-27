from vector2 import repo
from vector2.db import add, db, find, get

from features.tasks.models import Task


@repo
class TaskRepo:
    @db
    def create(self, title: str) -> Task:
        return add(Task(title=title))

    @db
    def one(self, id: int) -> Task:
        return get(Task, id)

    @db
    def all(self) -> list[Task]:
        return find(Task, order=Task.id, limit=100)
