## What you build

Tests that run the app inside the test process, with no port and no network. The dev flavor of `vector.toml` gains the `testing` module and a test database named `todo_test.db`. A new file `test_tasks.py` holds plain test functions that use the `client` fixture.

## How it works

- `vector.toml` adds `[flavors.dev.modules]` with `testing` and `[flavors.dev.db]` with `name = "todo_test.db"`; `vector2 dev` reads this file too.
- `test_tasks.py` makes `ANN` and `EVE` with `caller(...)` and their tenants and permissions.
- `client` calls the routes inside the test. A refusal is an answer with a status, not an error of the test.
- `json=NewTask("Buy milk")` is the body, and `caller=ANN` is who sends it. Nobody needs a token here.
- Each run begins with an empty database, so the tests do not depend on what was there.

## If it does not work

- The client refuses to start when a database name lacks `test` or `:memory:`; give the dev database a name with `test`.
- `pytest` is not found: install it into the environment of the app, `uv pip install pytest`.
- `vector2 dev` shows no tasks any more: in `dev` the app now uses `todo_test.db`, and the tests empty it.
