## What you build

The tasks now live in a SQLite table. The app still answers `/tasks` with POST and GET, and `/tasks/{id}` with GET, but the unit no longer holds tasks in memory. A new `models.py` defines the table and the request body, and a new `repo.py` holds the database calls behind `@db`. `vector.toml` turns on the `db` and `sqlite` modules and points the database at `todo.db`.

## How it works

- `vector.toml` names `db` and `sqlite` in `[modules] use`, and sets `[db]` to `kind = "sqlite"` with `name = "todo.db"`.
- `models.py` defines `Task(Model)` with `id`, `title` and `done`, and moves `NewTask` here as a dataclass.
- `repo.py` marks `TaskRepo` with `@repo`; `create`, `one` and `all` are `@db` functions whose bodies are read once at the start and then run as plans.
- `unit.py` removes `Store`, asks for `repo: TaskRepo`, and makes `add`, `all` and `one` async methods that `await` the repo.
- `vector2 dev` creates the table itself and writes the folder `migrations`; the tasks stay in `todo.db` after a restart.

## If it does not work

- A GET for a missing id answers `404` with `E_NOT_FOUND`; use an id that exists.
- A POST with an empty title answers `400` with `must have at least 1 character`; send a title with at least one character.
- When the app does not start, run `vector2 check`: it names the wrong line or key.
