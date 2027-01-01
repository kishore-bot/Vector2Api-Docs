Vector2API 2.0 is not a small update of 1.0.0. This appendix lists differences that we checked on both sides:
the code and guides of 1.0.0, and the guides of 2.0. It is not a complete list. Plan the move as a rewrite of
the parts around your code, not as a change of version number.

| In 1.0.0 | In 2.0 | Where to read |
| --- | --- | --- |
| The program is `vector` | The program is `vector2` | [start.md](start.md) |
| Table `[database]` in `vector.toml` | Table `[db]` | [database.md](database.md) |
| A `Db` handle, and classes built on `Repo[...]` with `query(...)` | `@db` functions with words such as `add` and `find`, in classes marked `@repo` | chapter 7 |
| `from vector2 import Model, Ref, key` | `from vector2.db import Model, Ref, key` | chapter 7 |
| `from vector2 import Access, Can, Role, rule` | `from vector2.roles import Access, Can, Role, rule` | chapter 9 |
| `@command(idempotent=True)` | `@command(once=True)` with the header `Idempotency-Key` | chapter 8 |
| `@before` and `@after` around handlers | `@around` and `@guard` | [around.md](around.md) |
| A value that fails validation is a 400 | 422 when read and wrong; 400 only when the request cannot be read | chapter 5 |
| Features are part of the install | Databases, login, jobs and more are modules: `vector2 install NAME` | chapter 10 |
| Python 3.15 | Python 3.13, 3.14 or 3.15 | [start.md](start.md) |

## What stays

The idea of typed units is the same: `@unit`, `@query`, `@command`, dataclasses for input and output,
`Model` classes with `tenant=True`, and `@on(blocking)` and `@on(cpu)` for slow code.

## How to move

1. Make a new 2.0 app beside the old one.
2. Move the classes for input and output first: they change least.
3. Write the tables as models and the database work as `@db` functions.
4. Move roles and rules, and check who may call each route.
5. Write the same tests for both and compare the answers.
6. Move the data with a database tool of your choice; do not point both versions at one database.
