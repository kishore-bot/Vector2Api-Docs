from vector2 import Created, NotFound, command, provider, query, unit

from features.tasks.dto import NewTask, TaskOut


@provider
class Store:
    def __init__(self) -> None:
        self._tasks: dict[int, TaskOut] = {}
        self._next_id = 1

    def add(self, title: str) -> TaskOut:
        task = TaskOut(self._next_id, title, False)
        self._next_id += 1
        self._tasks[task.id] = task
        return task

    def all(self) -> list[TaskOut]:
        return list(self._tasks.values())

    def get(self, id: int) -> TaskOut | None:
        return self._tasks.get(id)


@unit
class Tasks:
    store: Store

    @command(path="/", public=True, success=Created("/tasks/{id}"))
    def add(self, new: NewTask) -> TaskOut:
        return self.store.add(new.title)

    @query(path="/", public=True)
    def all(self) -> list[TaskOut]:
        return self.store.all()

    @query(path="/{id}", public=True)
    def get(self, id: int) -> TaskOut:
        task = self.store.get(id)
        if task is None:
            raise NotFound(f"there is no task {id}")
        return task
