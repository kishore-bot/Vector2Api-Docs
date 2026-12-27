from vector2 import repo
from vector2.db import add, db, find, get, optional, page

from features.tasks.models import Task, TaskPage


@repo
class TaskRepo:
    @db
    def create(self, title: str) -> Task:
        return add(Task(title=title))

    @db
    def one(self, id: int) -> Task:
        return get(Task, id)

    @db
    def listed(self, text: str | None, done: bool | None, size: int, after: str | None) -> TaskPage:
        return page(Task, into=TaskPage, where=[optional(Task.title.contains(text, case=False)), optional(Task.done == done)], order=Task.id, size=size, cursor=after)
