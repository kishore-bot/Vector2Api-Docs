## What you build

A signed-in user asks the agent about their tasks. The agent may call only `Tasks.listed`, with the rights of the person who asks. A command stores a short note about the user, and a query lists the notes. A stand-in model on port 9000 answers, so no key or network is needed.

## How it works

- `vector.toml` adds `ai` and `agents` to `[modules] use` and sets `[ai]` to `provider = "openai"`, `model = "small"`, `base_url = "http://127.0.0.1:9000/v1"`.
- `features/tasks/helper.py` adds `Helper` at `/helper`; `ask` is an agent with `memory=Memory(recall=10)` and `tools=["Tasks.listed"]`, while `remember` and `notes` use `Inject[Agents]`.
- `features/tasks/__init__.py` registers `Helper` beside `Tasks` in `tasks = Feature(Tasks, Helper)`.
- `model.py` beside `app.py` is the stand-in for a model. With a real provider you delete it, and change `[ai]`.

## If it does not work

- The agent gives an error or `"state":"failed"`: the stand-in on port 9000 does not run. Start `python model.py` in a terminal of its own, and leave it open.
- A call returns `401`: no token or a bad token; use `ann-token` or `bob-token`.
