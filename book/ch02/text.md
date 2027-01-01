This chapter builds a small service that a team can use: short names for long addresses. Somebody adds the
name `venv` once, and from then on `/go/venv` sends a browser to the page about virtual environments. It
needs a table, a few routes, a rule about who may change things, and a redirect. You see each part once,
without all the detail. The chapters after this one take the parts one at a time.

Make a folder `golinks` with the files of this chapter.

## The settings

{{file app/vector.toml}}

`[modules]` lists the parts of the engine that this app uses on top of the core. `db` is the part that
works with tables, and `sqlite` is the driver for SQLite, a database in a single file that needs no server.
Install both first, in the folder `golinks` and with the environment of chapter 1 active:
`vector2 install db sqlite`. It also writes a `pyproject.toml` that records what was installed, and leaves the
`[modules]` line as it is.

The last table, `[answers]`, names the web sites that this app may send a browser to. It has an effect that
you might not expect, and we come back to it.

## The table

{{file app/model.py}}

A class that inherits from `Model` is a table. `Link` becomes the table `links`, with one column for each
field. `key()` marks the primary key. Here the name is the key, so two links cannot have the same name.

## What goes in and what goes out

{{file app/dto.py}}

These are plain dataclasses. They describe what a client may send and what it gets back. `NewLink` is the
body of a request that adds a link, and `LinkOut` is a link as the client sees it. `Pattern` says what a
string must look like, and the engine checks it before your code runs.

## The database functions

{{file app/repo.py}}

Each method marked `@db` is one operation on the database, written with a few words: `add` a row, `find`
rows, `get` one row by its key, `save` some fields of a row, `remove` rows. The body of such a method is
not run for each request. The engine reads it once when the app starts, and turns it into a plan that it
then runs itself. Two things follow. You cannot use `if` or a loop in these functions as you would in
Python. And a mistake in one of them is found at the start, not at the first request.

`into=LinkOut` in `find` says which class the rows become: only the columns that `LinkOut` has are read.

`@repo` marks the class that holds them, so that the engine can hand it to the classes that need it.

## The routes

{{file app/app.py}}

Read it next to the table of paths that `check` prints:

{{seen "check"}}

- `repo: LinkRepo` in the class body asks the engine for the repo. You never create it.
- A `@db` function is called with `await`.
- `allow="links:write"` means: only a caller who has this permission. The other reading routes have
  `public=True`.
- `success=Created("/go/{name}")` answers 201 in place of 200, and sets the header `Location` to the new
  link.
- `-> Redirect` answers with a redirect in place of JSON.
- `tokens=` gives fixed tokens to fixed callers. A `Caller` is a tenant, a user and a list of permissions.
  This is for development only: outside the `dev` flavor an app with fixed tokens refuses to start. Real
  logins are chapter 9.

## Try it

Start `vector2 dev`. It makes the file `golinks.db`, creates the table, and records that change in a folder
`migrations`. Keep that folder in version control. Then add a link, with the token in the header:

{{seen "add"}}

The status is 201 and `location` is the short address. Add the same name again:

{{seen "taken"}}

The name is the key of the table, so the database refused it, and the engine turned that into a 409 with
the field that is at fault. You wrote no code for it.

Without a token:

{{seen "nobody"}}

And with a name and an address that break the patterns:

{{seen "bad"}}

Both problems are reported in one answer. Your method did not run.

Now follow the link. `curl` shows the redirect and does not follow it:

{{seen "go"}}

Change where it points, then list what there is:

{{seen "change"}}

{{seen "list"}}

Delete it, and try to follow it:

{{seen "delete"}}

{{seen "gone"}}

`get` of a row that is not there is a 404 by itself.

## Why only two sites

The app can only redirect to `docs.python.org` and `github.com`. The list is in `vector.toml`, and the
pattern in `dto.py` repeats it, so that a wrong address is refused when it is added and not when somebody
follows it.

A link shortener that can send a browser anywhere is useful to somebody who wants to hide where a link
goes, for example in a mail that looks like it comes from your company. This app refuses that by design. If
your code returns a `Redirect` to an origin that is not in the list, the client gets a 500 and the reason is
written to the log. So when you allow a new site, change both places.

## A mistake: counting visits in a GET

It is natural to want to know how often a link is used. You add a column:

{{file app_counter/model.py}}

and count in the function that the redirect calls:

{{file app_counter/repo.py lines=20-23}}

`check` is satisfied:

{{seen "check-counter"}}

Then somebody adds a link and follows it:

{{seen "counter-add"}}

{{seen "counter-go"}}

The route is a `@query`, and a `@query` only reads. The write is refused while the request runs, not at the
start, which is a reason to call every route once in a test before you rely on it. The client learns only
`internal error`. The log of the server says what happened:
`LinkRepo.one writes, and it was called by a @query, which only reads: use @command`.

Why is reading and writing separated at all? A `GET` is something that browsers, mail programs and search
engines send on their own, and send twice. A program that only reads can be repeated, cached and run on a
copy of the database. A write that hides in a `GET` runs whenever any of those programs looks at your link.

So the app of this chapter does not count. Work that should happen because of a request but not as part of
it, such as counting, belongs to chapter 12.

## When not to use this

SQLite is one file on one computer. It suits a team tool, a prototype, or a service with few writes. When
several servers must share the data, or many requests write at the same moment, use PostgreSQL: the model,
the functions and the routes stay as they are, and only `[modules]` and `[db]` change.

Fixed tokens are for your own computer. A shortener that other people use needs logins.

## Summary

- A `Model` class is a table, and `@db` methods are the operations on it. The engine reads them at the
  start.
- Dataclasses describe input and output. Their field rules are checked before your code runs.
- A `@unit` holds routes. It asks for a repo by type.
- `allow=` closes a route to callers without a permission; `public=True` opens it.
- `Created`, `NoContent` and `Redirect` choose the status and headers.
- A `@query` only reads.

The next chapter looks at classes and routes in full: paths, methods, success codes and answers.
