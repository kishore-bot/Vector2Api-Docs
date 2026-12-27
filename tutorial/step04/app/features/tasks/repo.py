from vector2 import repo
from vector2.db import add, db, get, optional, page

from features.tasks.dto import TaskOut, TaskPage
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
    def listed(
        self,
        text: str | None,
        done: bool | None,
        size: int,
        after: str | None,
    ) -> TaskPage:
        return page(
            Task,
            into=TaskPage,
            where=[
                optional(Task.title.contains(text, case=False)),
                optional(Task.done == done),
            ],
            order=Task.id,
            size=size,
            cursor=after,
        )
