from vector2 import repo
from vector2.db import add, check, db, find, get, load, optional, page, save

from features.tasks.dto import ChangeOut, NoticeOut, TaskPage
from features.tasks.errors import TaskDone
from features.tasks.model import Change, Comment, Notice, Task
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

    @db
    def finish(self, id: int, user_id: str) -> Task:
        task = get(Task, id, lock=True)
        check(task.done == False, TaskDone("this task is done already"))
        save(Task, id, done=True)
        add(Change(task_id=id, user_id=user_id, what="finished"))
        return get(Task, id)

    @db
    def changes(self, id: int) -> list[ChangeOut]:
        return find(Change, into=ChangeOut, where=[Change.task_id == id], order=Change.id, limit=100)

    @db
    def notice(self, text: str) -> Notice:
        return add(Notice(text=text))

    @db
    def notices(self) -> list[NoticeOut]:
        return find(Notice, into=NoticeOut, order=Notice.id.desc(), limit=20)
