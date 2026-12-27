## What you build

Each home or company sees only its own rows. **Delete `todo.db` and the folder `migrations` before you start this step.** Ann and Bob belong to `home`; Eve belongs to `work`. Ann adds a task, Bob sees it, Eve sees no tasks and cannot write to Ann's task. No answer holds `tenant_id`. The engine adds the tenant of the caller to every statement.

## How it works

- `model.py`: `class Task(Model, tenant=True):` and `tenant_id: str` right after `id: int = key()`.
- `model.py`: `class Comment(Model, tenant=True):` and `tenant_id: str` right after `id: int = key()`.
- `app.py`: `"eve-token": Caller("work", "eve", ("tasks:read", "tasks:write"))` adds Eve of tenant `work`.
- `repo.py`, `unit.py` and `dto.py` do not change: the engine adds the caller's tenant to every statement.
- A row of another tenant is "not found", not "forbidden".

## If it does not work

- `vector2 dev` says `not done: these changes need a person`. The old rows have no tenant, and nothing guesses one. In dev, delete `todo.db` and the folder `migrations`, then start again. Never do that with real data: [migrations](database.md#migrations) say how.
- If Eve still sees a row of `home`, check that `tenant=True` stands on both model classes and that `tenant_id` comes after the key.
