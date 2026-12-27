from vector2 import command, query, unit

from features.tasks.models import NewTask, Task
from features.tasks.repo import TaskRepo


@unit
class Tasks:
    repo: TaskRepo

    @command(path="/", public=True)
    async def add(self, new: NewTask) -> Task:
        return await self.repo.create(new.title)

    @query(path="/", public=True)
    async def all(self) -> list[Task]:
        return await self.repo.all()

    @query(path="/{id}", public=True)
    async def one(self, id: int) -> Task:
        return await self.repo.one(id)
