from typing import Annotated

from vector2 import Caller, Created, Flow, Range, Send, command, query, stream, unit
from vector2.jobs import job

from features.tasks.dto import ChangeOut, CommentOut, NewComment, NewTask, NoticeOut, TaskOut, TaskPage
from features.tasks.events import TaskFinished
from features.tasks.errors import TaskDone
from features.tasks.repo import TaskRepo
from features.tasks.views import TaskFull


@unit
class Tasks:
    repo: TaskRepo
    finished: Send[TaskFinished]
    feed: Flow[TaskFinished]

    @command(path="/", allow="tasks:write", success=Created("/tasks/{id}"))
    async def add(self, new: NewTask) -> TaskOut:
        task = await self.repo.create(new.title)
        return task

    @query(path="/", allow="tasks:read")
    async def all(
        self,
        text: str | None = None,
        done: bool | None = None,
        size: Annotated[int, Range(1, 100)] = 20,
        after: str | None = None,
    ) -> TaskPage:
        return await self.repo.listed(text, done, size, after)

    @query(path="/{id}", allow="tasks:read")
    async def get(self, id: int) -> TaskFull:
        return await self.repo.one(id)

    @command(path="/{id}/comments", allow="tasks:write", success=Created("/tasks/{task_id}"))
    async def comment(self, id: int, new: NewComment) -> CommentOut:
        comment = await self.repo.comment(id, new.text)
        return comment

    @command(path="/{id}/finish", allow="tasks:write", errors=[TaskDone])
    async def finish(self, id: int, caller: Caller) -> TaskOut:
        task = await self.repo.finish(id, caller.user_id)
        await self.finished(TaskFinished(task.id, task.title))
        await self.tell.later(task.id, task.title)
        return task

    @query(path="/{id}/changes", allow="tasks:read")
    async def changes(self, id: int) -> list[ChangeOut]:
        return await self.repo.changes(id)

    @job(retries=3, deadline="30s")
    async def tell(self, id: int, title: str) -> None:
        await self.repo.notice(f"{title} is done")

    @query(path="/notices", allow="tasks:read")
    async def notices(self) -> list[NoticeOut]:
        return await self.repo.notices()

    @stream(allow="tasks:read")
    def live(self) -> Flow[TaskFinished]:
        return self.feed
