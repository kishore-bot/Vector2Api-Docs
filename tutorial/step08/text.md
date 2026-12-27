## What you build

A task can be finished once. POST /tasks/{id}/finish marks it done and stores a Change row with who did it. GET /tasks/{id}/changes lists those rows. A second finish of the same task is refused with 409.

## How it works

- `models.py` adds `Change`, a tenant table with `task_id`, `user_id` and `what`.
- `repo.py` `finish` reads the task with `get(Task, id, lock=True)`, so two writers cannot pass the check at the same time.
- `check(task.done == False, Conflict("this task is done already"))` stops the command before any write; because a `@command` is one transaction, no `Change` is stored either.
- `save(Task, id, done=True)` and `add(Change(...))` run together, then `get(Task, id)` returns the finished task.
- `changes` reads up to 100 rows of one task in key order.
- `unit.py` hands `caller.user_id` from POST /tasks/{id}/finish to the repo.

## If it does not work

- A second finish answers 409 with `this task is done already`; the first answer stays and no new change row appears.
- A caller without `tasks:write` answers 403; use a token that has it, or add the permission to this one in `app.py`.
- `vector2 check` names a missing import or a wrong type; fix it and run `vector2 check` again.
