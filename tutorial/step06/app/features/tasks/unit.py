from typing import Annotated

from vector2 import Range, command, query, unit

from features.tasks.models import Comment, NewComment, NewTask, Task, TaskFull, TaskPage
from features.tasks.repo import TaskRepo


@unit
class Tasks:
    repo: TaskRepo

    @command(path="/", allow="tasks:write")
    async def add(self, new: NewTask) -> Task:
        return await self.repo.create(new.title)

    @command(path="/{id}/comments", allow="tasks:write")
    async def comment(self, id: int, new: NewComment) -> Comment:
        return await self.repo.comment(id, new.text)

    @query(path="/", allow="tasks:read")
    async def listed(self, text: str | None = None, done: bool | None = None, size: Annotated[int, Range(1, 100)] = 20, after: str | None = None) -> TaskPage:
        return await self.repo.listed(text, done, size, after)

    @query(path="/{id}", allow="tasks:read")
    async def one(self, id: int) -> TaskFull:
        return await self.repo.one(id)
