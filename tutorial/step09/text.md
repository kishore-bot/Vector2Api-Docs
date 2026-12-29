## What you build

After a task is finished, a background job writes a notice. The client does not wait for it. A new table `Notice` holds the notices, and GET /tasks/notices lists the newest 20 for the tenant.

## How it works

- `vector2 install jobs` brings the module. `vector.toml` adds `"jobs"` to `use` and sets `[jobs] poll = "200ms"`.
- `model.py` adds `class Notice(Model, tenant=True)` with `id`, `tenant_id` and `text`.
- `dto.py` adds `NoticeOut` with `id` and `text`.
- `repo.py` adds `notice` to write one notice and `notices` to read the newest 20 with `order=Notice.id.desc(), limit=20`.
- `unit.py` adds `@job(retries=3, deadline="30s") async def tell` which writes `f"{title} is done"`; `finish` keeps the task, calls `await self.tell.later(task.id, task.title)`, then returns it; GET /tasks/notices is allowed for `tasks:read`.

## If it does not work

- `vector2 check` prints `warning:` or `error:`: fix the names and imports, then run `check` again.
- The notice list is empty or missing `Buy milk is done`: the job runs after the command ends; wait a moment and call GET /tasks/notices again.
- Another tenant sees `[]`: notices belong to the tenant of the request.
