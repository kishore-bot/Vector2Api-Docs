## What you build

A watcher at `GET /tasks/live` sees a task the moment it is finished. Ann finishes task 1, and Bob, who is already watching, receives `{"id":1,"title":"Buy milk"}` without reloading. The event travels from `finish` to every reader of the same tenant.

## How it works

- `features/tasks/events.py` defines `@event` on `TaskDone`, with `id` and `title`, so the type says who sends and who reads.
- `unit.py` adds `finished: Send[TaskDone]` and `feed: Flow[TaskDone]` to `Tasks`.
- `finish` sends `await self.finished(TaskDone(task.id, task.title))` before it returns, and the event leaves after the commit.
- `live` is `@stream(allow="tasks:read")`, a plain `def` that returns `self.feed`, served at `GET /tasks/live`.
- A tenant sees only its own events; events stay in one process, and `durable=True` with the module `events` is for more.

## If it does not work

- Bob sees 401 without a bearer token, or 403 without `tasks:read`; check the token and the permission.
- A slow reader loses the oldest events; `reader.missed` says how many.
- With several workers the app does not start unless the event says `local=True` or `durable=True`.
