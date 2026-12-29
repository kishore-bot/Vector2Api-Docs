## What you build

The tasks now live in a SQLite table instead of memory. The routes stay the same: add a task, list tasks, and read one task by id. `vector2 dev` makes the table and writes the `migrations` folder, and the tasks remain after a restart.

## How it works

- `model.py` declares `class Task(Model)` with `id`, `title` and `done`; `id` is filled by the database.
- `repo.py` holds `TaskRepo` with `@db` functions: `create` adds a row, `one` reads one row with `into=TaskOut`, and `all` reads up to 100 rows ordered by id.
- `unit.py` asks for `repo: TaskRepo`, its methods are `async def` and `await` the repo, and a route answers with `TaskOut` so only its fields leave the app.
- `vector2 install sqlite` brings the modules `sqlite` and `db`. `vector.toml` turns them on and points the database at `todo.db`.

## If it does not work

- `vector2 check` names a module that is not installed: run `vector2 install sqlite`, which also brings `db`.
- Reading a task that is missing gives `E_NOT_FOUND` with status 404: check the id.
- A title with no characters gives status 422 and says it must have at least 1 character: send a longer title.
