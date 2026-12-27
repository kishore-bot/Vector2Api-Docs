## What you build

GET /tasks returns a page of tasks instead of the whole list. The caller can filter by title text and by done state, and move to the next page with the `after` value from the previous answer.

## How it works

- `dto.py` adds `TaskPage`, which holds `tasks: list[TaskOut]` and `next: str | None`.
- `repo.py` renames `all` to `listed` and calls `page(Task, into=TaskPage, ...)`, so only the columns of `TaskOut` are read.
- `optional(...)` leaves out a filter when its argument is `None`, so an unset `text` or `done` matches everything.
- `unit.py` reads `text`, `done`, `size` and `after` from the query string and passes them to `repo.listed`.
- `next` is `null` on the last page; the client uses its value as `after` for the next call.

## If it does not work

- `vector2 check` shows `warning:` or `error:`; fix the named lines and run it again.
- `size=0` answers 422 with `E_VALIDATION`; use a size from 1 to 100.
- An `after` that was not given by `next` is refused: send back exactly the text of the last answer, or leave it out for the first page.
