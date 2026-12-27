## What you build

After a task is finished, a job writes a notice in the background. The client gets the finished task at once and does not wait for the notice. GET /tasks/notices lists the newest 20 notices for the tenant of the caller.

## How it works

- `vector.toml` adds `jobs` to `[modules] use` and sets `[jobs] poll = "200ms"` so the engine picks up background jobs.
- `models.py` adds `Notice(Model, tenant=True)` with `id`, `tenant_id` and `text`.
- `repo.py` adds `notice` to store one notice and `notices` to read the newest 20 with `order=Notice.id.desc()` and `limit=20`.
- `unit.py` adds `@job(retries=3, deadline="30s") async def tell(self, id: int, title: str) -> None` which writes `f"{title} is done"`.
- `finish` keeps the task from `repo.finish`, then calls `await self.tell.later(task.id, task.title)`, then returns it.
- `notices` is a `@query(path="/notices", allow="tasks:read")` that returns `list[Notice]`.

## If it does not work

- The start fails with a missing module or setting: run `vector2 check` and fix `vector.toml`.
- The notice is not there at once: the engine looks for new jobs every 200 ms here. Ask again a moment later.
- The same notice stands there twice: a job runs at least once, and after a crash maybe again. Work that must not happen twice needs a check of its own.
