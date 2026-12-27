from typing import Annotated

from vector2 import Created, Range, command, query, unit

from features.tasks.dto import CommentOut, NewComment, NewTask, TaskOut, TaskPage
from features.tasks.repo import TaskRepo
from features.tasks.views import TaskFull


@unit
class Tasks:
    repo: TaskRepo

    @command(path="/", public=True, success=Created("/tasks/{id}"))
    async def add(self, new: NewTask) -> TaskOut:
        task = await self.repo.create(new.title)
        return task

    @query(path="/", public=True)
    async def all(
        self,
        text: str | None = None,
        done: bool | None = None,
        size: Annotated[int, Range(1, 100)] = 20,
        after: str | None = None,
    ) -> TaskPage:
        return await self.repo.listed(text, done, size, after)

    @query(path="/{id}", public=True)
    async def get(self, id: int) -> TaskFull:
        return await self.repo.one(id)

    @command(path="/{id}/comments", public=True, success=Created("/tasks/{task_id}"))
    async def comment(self, id: int, new: NewComment) -> CommentOut:
        comment = await self.repo.comment(id, new.text)
        return comment
