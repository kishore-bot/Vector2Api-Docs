## What you build

A signed-in user can ask the agent about the todo list. The agent may call only `Tasks.all`, with the rights of the user who asks, and it keeps up to ten notes about that user. Two new routes let the user store and read those notes.

## How it works

- `vector2 install ai agents` brings the two modules. `vector.toml` adds `"ai"` and `"agents"` to `[modules] use` and sets `[ai]` to the stand-in model on port 9000.
- `features/tasks/dto.py` adds `NewNote` with `text` of 1 to 500 characters.
- `features/tasks/helper.py` defines `Helper` at `/helper`: `ask` is an agent with `memory=Memory(recall=10)` and `tools=["Tasks.all"]`, `remember` stores a note, and `notes` lists them.
- `features/tasks/__init__.py` passes `Helper` to `Feature(Tasks, Helper)` so the engine serves its routes.
- `fake_model.py` beside `app.py` answers instead of a real model, so no key or network is needed.

## If it does not work

- `vector2 check` prints `warning:` or `error:` instead of `ok`: fix the named file and line, then run it again.
- A call to `/helper/ask` returns 401: sign in with a token, as the agent needs a signed-in caller.
- The answer does not name the task: check that `fake_model.py` is running on port 9000 and that the tool result contains the title.
