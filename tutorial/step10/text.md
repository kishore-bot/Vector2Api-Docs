## What you build

A watcher of `GET /tasks/live` sees at once when a task is finished. The new event `TaskFinished` carries `id` and `title`. `Tasks.finish` sends it before it returns, and `Tasks.live` streams it to every reader of the same tenant. New file: `features/tasks/events.py`.

## How it works

- `features/tasks/events.py`: `@event` on `@dataclass TaskFinished` with `id: int` and `title: str`.
- `unit.py`: `finished: Send[TaskFinished]` and `feed: Flow[TaskFinished]` declare who sends and who reads.
- `finish` calls `await self.finished(TaskFinished(task.id, task.title))` before `return task`; the event leaves after the commit.
- `live` is `@stream(allow="tasks:read")`, a plain `def` returning `Flow[TaskFinished]`, and it gives `self.feed` at `GET /tasks/live`.
- The type says who sends and who reads; a tenant sees only its own events.
- Events stay in one process; `durable=True` with the module `events` is for more.

## If it does not work

- `vector2 check` shows `warning:` or `error:` when `TaskFinished` has no sender or no reader. Add the field or the method, then run `vector2 check` again.
- Without a bearer token the answer is 401 `E_UNAUTHORIZED`; without `tasks:read` it is 403. Send a token with that permission.
- With `workers` over 1 the app does not start unless the event says `local=True` or `durable=True`. Use one worker, or add one of those options.
- When the app stops, readers get what they hold and then the end.
