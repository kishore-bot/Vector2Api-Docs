For somebody who has built with FastAPI. The table says where the things that you know live here. It does not
compare speed or say that one is better; the ideas differ, and chapter 4 explains the main difference.

| In FastAPI | Here | Chapter |
| --- | --- | --- |
| An app object and routes as functions | `App(...)` with `@unit` classes | 1, 3 |
| `APIRouter` | a unit, or a feature for a whole folder | 3, 10 |
| `@app.get`, `@app.post` | `@query` for reads, `@command` for writes | 3 |
| Pydantic models | dataclasses with rules in `Annotated` | 5 |
| `response_model` | the return type of the method | 3 |
| `Depends` | a class asks by type; the engine creates and closes | 6 |
| Settings classes | `@settings` classes and `vector.toml` | 6 |
| `HTTPException` | `NotFound`, `Conflict` and other classes of `VectorError` | 8 |
| Exception handlers | `@on_error` | 8 |
| Security dependencies | `allow=`, roles, and the `login` or `oidc` module | 9 |
| An ORM of your choice | `Model` classes and `@db` functions | 7 |
| Alembic or another migration tool | `vector2 migrate` | 7 |
| `BackgroundTasks` or a task queue | `@job` | 12 |
| Middleware | `@around` and `@guard` | [around.md](around.md) |
| `lifespan` | `@on_start` and `@on_stop`, and providers with `yield` | 6 |
| `yield` in a path operation, `StreamingResponse`, server-sent events | `@stream` and `Flow` | 14 |
| WebSocket routes | `@session` | 14 |
| `TestClient` | the module `testing` | 10 |
| The automatic docs at `/docs` and `/redoc` | the module `openapi`, which serves `/docs` | 17 |

## Things that work differently

- **Routes are closed unless opened.** A method without `public=True` needs a caller.
- **Every method states its return type**, and only the fields of that type leave.
- **A body must be a class.** A `dict` is refused at the start.
- **A `@db` body is a description**, not code that runs per request. Do not write `if` in it.
- **The server is part of it.** FastAPI is run by an ASGI server such as Uvicorn. Here `vector2 dev` and
  `vector2 run` serve by themselves.
- **An unknown field in a body is refused**, and the refused value is never sent back.

## Moving one app

Move one group of routes at a time. Write the dataclasses first, then the unit, then the tables. Keep the old
service running beside it and compare the answers for the same requests. Check who may call each route: where
FastAPI was open by default, decide now, and write it down in the code.

The left column was checked against the documentation at [fastapi.tiangolo.com](https://fastapi.tiangolo.com/),
read on 1 January 2027, when its newest release was 0.170.9 of 31 December 2026.
