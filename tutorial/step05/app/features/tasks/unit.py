from typing import Annotated

from vector2 import Range, command, query, unit

from features.tasks.models import Comment, NewComment, NewTask, Task, TaskFull, TaskPage
from features.tasks.repo import TaskRepo


@unit
class Tasks:
    repo: TaskRepo

    @command(path="/", public=True)
    async def add(self, new: NewTask) -> Task:
        return await self.repo.create(new.title)

    @command(path="/{id}/comments", public=True)
    async def comment(self, id: int, new: NewComment) -> Comment:
        return await self.repo.comment(id, new.text)

    @query(path="/", public=True)
    async def listed(self, text: str | None = None, done: bool | None = None, size: Annotated[int, Range(1, 100)] = 20, after: str | None = None) -> TaskPage:
        return await self.repo.listed(text, done, size, after)

    @query(path="/{id}", public=True)
    async def one(self, id: int) -> TaskFull:
        return await self.repo.one(id)
