## What you build

A task can be finished once. POST /tasks/{id}/finish marks the task done and stores a Change row with who did it and what happened. GET /tasks/{id}/changes lists those changes for one task, at most 100. A second finish is refused with 409, and nothing is written.

## How it works

- `errors.py` adds `TaskDone(Conflict)`, an own error with the 409 status and code of `Conflict`.
- `model.py` adds `Change` with `task_id`, `user_id` and `what`, linked to `Task` so a removed task removes its changes.
- `repo.py` `finish` locks the task with `get(Task, id, lock=True)`, refuses with `check(task.done == False, TaskDone(...))`, then saves `done=True` and adds the `Change` row in one transaction.
- `repo.py` `changes` reads `Change` rows for one task with `find(..., into=ChangeOut, order=Change.id, limit=100)`.
- `unit.py` adds POST `/tasks/{id}/finish` with `errors=[TaskDone]` and GET `/tasks/{id}/changes`, answered by `TaskOut` or `list[ChangeOut]`.

## If it does not work

- Finishing the same task twice answers 409 `this task is done already`, and the second call stores no `Change`.
- A caller without `tasks:write` gets 403 on `/tasks/{id}/finish`.
- `vector2 check --json` reports a wrong name, type or missing import before the app runs.
