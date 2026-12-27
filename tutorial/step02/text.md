## What you build

A todo list with three routes. `POST /tasks` adds a task and answers 201 with the new task. `GET /tasks` lists all tasks. `GET /tasks/{id}` returns one task, or 404 when it is missing. Bodies and answers are typed classes, never dicts. A wrong title, such as an empty one, gives 422.

## How it works

- `dto.py` holds `NewTask` with `title: Annotated[str, MinLen(1), MaxLen(200)]` and `TaskOut` with `id`, `title` and `done`.
- `unit.py` defines `Store`, a `@provider` kept in memory, and `Tasks`, a `@unit` that asks for it as `store: Store`.
- `POST /tasks` uses `@command(path="/", public=True, success=Created("/tasks/{id}"))`, so the answer is 201 with a `Location` header.
- `GET /tasks` answers `list[TaskOut]`; `GET /tasks/{id}` raises `NotFound(f"there is no task {id}")` when the id is absent.
- `vector.toml` drops the dev module table; `pyproject.toml` is unchanged.

## If it does not work

- `POST /tasks` with `{"title":""}` gives 422 and `must have at least 1 character`; send a title of one to 200 characters.
- `POST /tasks` with `{"titel":"..."}` gives 422 and `is not a known field`; use `title`.
- `GET /tasks/9` gives 404 and `E_NOT_FOUND`; use an id that exists.
- `vector2 check` reports `error:` or `warning:`; fix them before running.
