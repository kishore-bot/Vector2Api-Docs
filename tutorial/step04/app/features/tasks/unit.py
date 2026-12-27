from typing import Annotated

from vector2 import Range, command, query, unit

from features.tasks.models import NewTask, Task, TaskPage
from features.tasks.repo import TaskRepo


@unit
class Tasks:
    repo: TaskRepo

    @command(path="/", public=True)
    async def add(self, new: NewTask) -> Task:
        return await self.repo.create(new.title)

    @query(path="/", public=True)
    async def listed(self, text: str | None = None, done: bool | None = None, size: Annotated[int, Range(1, 100)] = 20, after: str | None = None) -> TaskPage:
        return await self.repo.listed(text, done, size, after)

    @query(path="/{id}", public=True)
    async def one(self, id: int) -> Task:
        return await self.repo.one(id)
