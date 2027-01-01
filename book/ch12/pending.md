Not in the book yet: the engine that the listings run on does not know this rule. To finish, in the next run:

1. Move `pending/app_unnamed` to `app_unnamed` in this folder.
2. Add to `try.toml` (a `[[before]]` with `name = "unnamed"`, `app = "app_unnamed"`, `run = "vector2 check"`, `code = 1`).
3. Put the text below into `text.md`, under "Two mistakes" (which becomes "Three mistakes"), run the chapter, read the
   message, and correct the sentence after it if the message says something else. Delete this file and `pending/`.

**A listener that nobody names.** `Notices` has a `@listen` method, but no route asks for the class. Here the
line `provide=[Notices]` is gone:

{{file app_unnamed/app.py}}

{{seen "unnamed"}}

Before this rule the listener never ran, and nothing told you. Name every such class in `App(..., provide=[...])`
or in the `Feature` of its folder: those with `@listen`, a `@job` with a schedule, `@webhook`, `@on_message`,
`@person_export` or `@person_erase`.
