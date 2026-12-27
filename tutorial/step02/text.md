## What you build

A todo list with three public routes. POST /tasks adds a task from a JSON body. GET /tasks lists all tasks. GET /tasks/{id} returns one task, or 404 when it is missing. The tasks live in an in-memory store that the unit asks for by type.

## How it works

- `features/tasks/unit.py` defines `NewTask` and `Task` as dataclasses, and `Store` as a `@provider` that keeps tasks in memory.
- `Tasks` is a `@unit` with `store: Store`, so the engine supplies the store.
- `add` uses `@command(path="/", public=True)` and takes one `NewTask` body; `MinLen(1)` and `MaxLen(200)` check the title.
- `all` uses `@query(path="/", public=True)` and returns `list[Task]`.
- `one` uses `@query(path="/{id}", public=True)` and raises `NotFound(f"there is no task {id}")` when the store has no such id.
- `app.py` builds `App(tasks)` and `vector.toml` no longer loads the testing module in dev.

## If it does not work

- A POST with an empty title gives 400 and `must have at least 1 character`; send a title with at least one character.
- A POST with an unknown field such as `titel` gives 400 and `is not a known field`; use `title`.
- GET /tasks/9 gives 404 and `E_NOT_FOUND`; use an id that exists.
- A body that is not JSON or lacks `Content-Type: application/json` gives 415; send valid JSON with the right content type.
