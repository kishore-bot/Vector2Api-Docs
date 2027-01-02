## What you build

A todo app that answers one question: is the feature ready? The first step only installs the engine and starts the app that `vector2 new todo` makes. Later steps add tasks, tables and a repo.

## How it works

- Install the engine first: `uv venv --python 3.15`, then `uv pip install "vector2api==2.0.0b3"` and `source .venv/bin/activate`. The tutorial runs on Linux or WSL.
- `vector2 new todo` makes the folder `todo` with its own `.venv` and puts the engine into it.
- `cd todo` and `source .venv/bin/activate` put the engine of the app on the path.
- `vector2 check` imports `app.py`, prints the routes and checks every flavor.
- `app.py` holds only `app = App(tasks)` and its imports.
- `features/greetings/unit.py` marks `Tasks` with `@unit` and `status` with `@query(public=True)`, so anyone may call `/greetings/status`.
- `vector.toml` sets `http_tcp = true`, so the server also answers over TCP and `curl` can reach it.
- `vector2 dev` starts the server on `https://127.0.0.1:8443` with a self-signed certificate in `.vector`, which is why `curl` needs `-k`.

## If it does not work

- `vector2 check` prints `error` and exits with 1: fix the code it names and run it again.
- `curl` fails with a certificate error: add `-k` or use the dev certificate from `.vector/cert.pem`.
- `vector2` is not found after `cd todo`: run `source .venv/bin/activate` or call `.venv/bin/vector2`.
- `vector2 new todo` says the folder already exists: remove it or pick another name.
