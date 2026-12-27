from vector2 import repo
from vector2.db import add, db, load, optional, page

from features.tasks.dto import TaskPage
from features.tasks.model import Comment, Task
from features.tasks.views import TaskFull


@repo
class TaskRepo:
    @db
    def create(self, title: str) -> Task:
        return add(Task(title=title))

    @db
    def comment(self, task_id: int, text: str) -> Comment:
        return add(Comment(task_id=task_id, text=text))

    @db
    def one(self, id: int) -> TaskFull:
        return load(TaskFull, id)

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
