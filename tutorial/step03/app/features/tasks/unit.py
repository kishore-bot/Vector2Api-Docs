from vector2 import Created, command, query, unit

from features.tasks.dto import NewTask, TaskOut
from features.tasks.repo import TaskRepo


@unit
class Tasks:
    repo: TaskRepo

    @command(path="/", public=True, success=Created("/tasks/{id}"))
    async def add(self, new: NewTask) -> TaskOut:
        task = await self.repo.create(new.title)
        return task

    @query(path="/", public=True)
    async def all(self) -> list[TaskOut]:
        return await self.repo.all()

    @query(path="/{id}", public=True)
    async def get(self, id: int) -> TaskOut:
        return await self.repo.one(id)
