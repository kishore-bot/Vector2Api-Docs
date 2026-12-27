## What you build

GET /tasks returns a page of tasks instead of the whole list. The query string can filter by title text and by done, and set the page size and the cursor for the next page. The answer holds the rows and a `next` value that is `null` on the last page.

## How it works

- `models.py` adds `TaskRow` with `id`, `title` and `done`, and `TaskPage` with `tasks: list[TaskRow]` and `next: str | None`.
- `unit.py` changes `all` to `listed` and reads `text`, `done`, `size` and `after` from the query string; `size` uses `Range(1, 100)` and defaults to 20.
- `repo.py` changes `all` to `listed` and calls `page(Task, into=TaskPage, ...)` with `optional(...)` around the two filters, so a `None` value leaves that filter out.
- `into=TaskPage` reads only the columns of `TaskRow`, and `next` is `null` when there are no more rows.

## If it does not work

- A request with `size=0` is refused with `E_VALIDATION` and status 400; use `size` from 1 to 100.
- An `after` that was not given by `next` is refused: send back exactly the text of the last answer, or leave it out for the first page.
