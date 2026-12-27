## What you build

Each home or company sees only its own rows. **Delete `todo.db` and the folder `migrations` before you start this step.** `Task` and `Comment` now carry `tenant_id`, and the engine adds the caller's tenant to every statement. Eve of tenant `work` cannot see or write Ann's rows of tenant `home`; she gets `404 E_NOT_FOUND`, not `403`.

## How it works

- `class Task(Model, tenant=True):` and `tenant_id: str` after the key in `features/tasks/models.py`.
- `class Comment(Model, tenant=True):` and `tenant_id: str` after the key in `features/tasks/models.py`.
- `"eve-token": Caller("work", "eve", ("tasks:read", "tasks:write"))` added to `App` in `app.py`.
- `repo.py` and `unit.py` stay the same: the engine adds the tenant to every read and write.
- A row of another tenant is "not found", not "forbidden".

## If it does not work

- `vector2 dev` says `not done: these changes need a person`. The old rows have no tenant, and nothing guesses one. In dev, delete `todo.db` and the folder `migrations`, then start again. Never do that with real data: [migrations](database.md#migrations) say how.
- If Eve still sees rows of another tenant, check that every token has a tenant and that no route is `public=True`.
- The answer to a missing token is still 401, and to a missing permission 403. Only the rows of another tenant are a 404.
