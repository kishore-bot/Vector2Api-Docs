## What you build

A task can have comments. Posting to `/tasks/{id}/comments` adds one comment to that task and answers with the new comment. The comment text needs 1 to 1000 characters. Getting `/tasks/{id}` now answers the task together with up to 50 comment texts and the number of comments. Deleting a task removes its comments.

## How it works

- `model.py` adds `Comment` with a `Ref` to `Task` that cascades deletes, and an `Index` on `task_id`.
- `dto.py` adds `NewComment` for the request body and `CommentOut` for the answer.
- `views.py` adds `TaskFull`, which reads `id`, `title`, `done`, a list of comment texts with `Children`, and a count with `Count`.
- `repo.py` adds `comment` to insert a `Comment`, and `one` now uses `load(TaskFull, id)`.
- `unit.py` adds `POST /tasks/{id}/comments` with `success=Created("/tasks/{task_id}")`, and `GET /tasks/{id}` answers `TaskFull`.

## If it does not work

- `vector2 check` prints `error:` or `warning:`; fix the named lines and run it again.
- A comment on a task that does not exist answers 404 with `E_NOT_FOUND`.
- `load` raises `NotFound` when the task is missing.
