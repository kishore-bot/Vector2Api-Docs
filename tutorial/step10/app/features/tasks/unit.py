from typing import Annotated

from vector2 import Caller, Flow, Range, Send, command, query, stream, unit
from vector2.jobs import job

from features.tasks.events import TaskDone
from features.tasks.models import Change, Comment, NewComment, NewTask, Notice, Task, TaskFull, TaskPage
from features.tasks.repo import TaskRepo


@unit
class Tasks:
    repo: TaskRepo
    finished: Send[TaskDone]
    feed: Flow[TaskDone]

    @command(path="/", allow="tasks:write")
    async def add(self, new: NewTask) -> Task:
        return await self.repo.create(new.title)

    @command(path="/{id}/comments", allow="tasks:write")
    async def comment(self, id: int, new: NewComment) -> Comment:
        return await self.repo.comment(id, new.text)

    @command(path="/{id}/finish", allow="tasks:write")
    async def finish(self, id: int, caller: Caller) -> Task:
        task = await self.repo.finish(id, caller.user_id)
        await self.finished(TaskDone(task.id, task.title))
        await self.tell.later(task.id, task.title)
        return task

    @stream(allow="tasks:read")
    def live(self) -> Flow[TaskDone]:
        return self.feed

    @query(path="/", allow="tasks:read")
    async def listed(self, text: str | None = None, done: bool | None = None, size: Annotated[int, Range(1, 100)] = 20, after: str | None = None) -> TaskPage:
        return await self.repo.listed(text, done, size, after)

    @query(path="/{id}", allow="tasks:read")
    async def one(self, id: int) -> TaskFull:
        return await self.repo.one(id)

    @query(path="/{id}/changes", allow="tasks:read")
    async def changes(self, id: int) -> list[Change]:
        return await self.repo.changes(id)

    @job(retries=3, deadline="30s")
    async def tell(self, id: int, title: str) -> None:
        await self.repo.notice(f"{title} is done")

    @query(path="/notices", allow="tasks:read")
    async def notices(self) -> list[Notice]:
        return await self.repo.notices()
