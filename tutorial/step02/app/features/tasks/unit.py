"""The paths of tasks, and who may call them."""

from dataclasses import dataclass
from typing import Annotated

from vector2 import MaxLen, MinLen, NotFound, command, provider, query, unit


@dataclass
class Task:
    id: int
    title: str
    done: bool = False


@dataclass
class NewTask:
    title: Annotated[str, MinLen(1), MaxLen(200)]


@provider
class Store:
    def __init__(self) -> None:
        self._tasks: dict[int, Task] = {}
        self._next_id = 1

    def add(self, new: NewTask) -> Task:
        task = Task(self._next_id, new.title)
        self._tasks[task.id] = task
        self._next_id += 1
        return task

    def all(self) -> list[Task]:
        return list(self._tasks.values())

    def get(self, id: int) -> Task | None:
        return self._tasks.get(id)


@unit
class Tasks:
    store: Store

    @command(path="/", public=True)
    def add(self, new: NewTask) -> Task:
        return self.store.add(new)

    @query(path="/", public=True)
    def all(self) -> list[Task]:
        return self.store.all()

    @query(path="/{id}", public=True)
    def one(self, id: int) -> Task:
        task = self.store.get(id)
        if task is None:
            raise NotFound(f"there is no task {id}")
        return task
