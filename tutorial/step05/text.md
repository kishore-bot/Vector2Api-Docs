## What you build

A task can have comments. Posting to `/tasks/{id}/comments` adds a comment to that task. Getting `/tasks/{id}` returns the task with up to 50 comment texts and the comment count. Deleting a task removes its comments because the link uses `on_delete="cascade"`.

## How it works

- `models.py` adds `Comment(Model)` with `task_id` marked `Ref(Task, on_delete="cascade")` and `Index()`.
- `models.py` adds `NewComment` for the request body and `TaskFull` for the answer. `TaskFull` reads comments with `Children(Comment.task_id, only=Comment.text, limit=50)` and counts them with `Count(Comment.task_id)`.
- `repo.py` adds `comment(self, task_id, text)` that calls `add(Comment(...))`. `one` now calls `load(TaskFull, id)` instead of `get(Task, id)`.
- `unit.py` adds `POST /tasks/{id}/comments` and changes `GET /tasks/{id}` to answer `TaskFull`.

## If it does not work

- A missing task shows `404` with `E_NOT_FOUND`. Check the id in the path.
- A comment with empty or too long text is refused. Check the body against `NewComment`.
- `vector2 check --json` reports an error if a name or a mark is wrong. Fix it and run `check` again.
- A write to a task that does not exist fails because the `Ref` link points to a missing row.
