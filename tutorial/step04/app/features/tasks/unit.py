from typing import Annotated

from vector2 import Created, Range, command, query, unit

from features.tasks.dto import NewTask, TaskOut, TaskPage
from features.tasks.repo import TaskRepo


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
    async def get(self, id: int) -> TaskOut:
        return await self.repo.one(id)
