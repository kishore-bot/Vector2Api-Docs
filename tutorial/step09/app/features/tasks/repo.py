from vector2 import Conflict, repo
from vector2.db import add, check, db, find, get, load, optional, page, save

from features.tasks.models import Change, Comment, Notice, Task, TaskFull, TaskPage


@repo
class TaskRepo:
    @db
    def create(self, title: str) -> Task:
        return add(Task(title=title))

    @db
    def comment(self, task_id: int, text: str) -> Comment:
        return add(Comment(task_id=task_id, text=text))

    @db
    def finish(self, id: int, user_id: str) -> Task:
        task = get(Task, id, lock=True)
        check(task.done == False, Conflict("this task is done already"))
        save(Task, id, done=True)
        add(Change(task_id=id, user_id=user_id, what="finished"))
        return get(Task, id)

    @db
    def changes(self, id: int) -> list[Change]:
        return find(Change, where=[Change.task_id == id], order=Change.id, limit=100)

    @db
    def one(self, id: int) -> TaskFull:
        return load(TaskFull, id)

    @db
    def listed(self, text: str | None, done: bool | None, size: int, after: str | None) -> TaskPage:
        return page(Task, into=TaskPage, where=[optional(Task.title.contains(text, case=False)), optional(Task.done == done)], order=Task.id, size=size, cursor=after)

    @db
    def notice(self, text: str) -> Notice:
        return add(Notice(text=text))

    @db
    def notices(self) -> list[Notice]:
        return find(Notice, order=Notice.id.desc(), limit=20)
