A project that works with three routes in one file does not stay that way. Code grows, people join, and one
day a change in one part breaks another part that nobody thought of. This chapter is about two tools against
that: a structure that the engine can check, and tests that run your app as a request would.

## Features

A **feature** is a folder with everything for one subject: its routes, its rules, its tables. This example is a
small library with two features, books and loans.

{{file app/app.py}}

The books feature lists its routes and its service:

{{file app/features/books/__init__.py}}

The layout inside a feature has a direction: `unit` may use `service` and `repo`, `repo` may use `model`, and
not the other way round. `dto.py`, the classes that go in and out, depends on nothing.

{{file app/features/books/model.py}}

{{file app/features/books/dto.py}}

{{file app/features/books/repo.py}}

{{file app/features/books/unit.py}}

## Talking across the border

Loans needs the title of a book. It must not reach into the files of books: the tables and the services of a
feature are private. What another feature may ask stands in its `api.py`:

{{file app/features/books/api.py}}

A `@contract` is a list of methods and types without any code. The books feature implements it:

{{file app/features/books/service.py}}

The loans feature names what it needs, and asks for the contract by type:

{{file app/features/loans/__init__.py}}

{{file app/features/loans/unit.py}}

`Unique()` on `book_id` says that only one loan may exist for a book.

The rest of loans:

{{file app/features/loans/model.py}}

{{file app/features/loans/repo.py}}

{{file app/features/loans/dto.py}}

`needs=("books",)` writes down which features loans asks. While everything runs as one app, the app starts
without it too. It becomes a rule when you run the features as separate services: then a service may call a
contract only when one of its features names the feature that owns it. Write it from the start. A call
through a contract passes values, not objects, so loans cannot change a book by accident, and the code stays
when the features move apart.

{{seen "check"}}

## A border that is broken

Somebody takes a short cut and imports the service of books:

{{file app_border/features/loans/unit.py lines=1-6}}

{{seen "border"}}

Without this check nobody would notice. The import works in Python, and the feature `books` can no longer be
changed without looking at `loans`.

Features may also not need each other in a circle. The engine finds circles of classes, of features, of
modules and more, and names the path of the circle and a way out.

## Tests

The module `testing` runs the app inside the test process: no port and no network. Each request still passes
the engine, so the login, the permissions, the validation and the database are checked as for a real
request.

Install the module and pytest first: `vector2 install testing` and `uv pip install pytest`.

The settings add `testing` for `dev` and give the database another name:

{{file app/vector.toml}}

{{file app/pyproject.toml}}

{{file app/conftest.py}}

The tests:

{{file app/test_library.py}}

The line in `conftest.py` loads the fixtures of the module for pytest, and `pyproject.toml` says which app
they start. `client` is such a fixture. `caller(...)` makes a caller by hand, so a test can be Ann, and
another can be Eve of another company.

{{seen "tests"}}

The second test checks a rule that is easy to break: the same book can be lent only once. The third checks
the tenant rule. Write such tests for the things that must never happen, not only for the happy path.

With SQLite each test client starts with an empty database, and PostgreSQL gets a new one for the run, so
you do not clean up by hand. MySQL, MongoDB and Neo4j are not made new. Mails are built and kept instead of
sent, and calls that change something on another computer are stopped. Not everything is held back: a `GET`
still leaves, and so do brokers, calls between services and a library of your own. Point those at your own
computer.

## A mistake: testing on your real data

Take the two lines for the test database out of `vector.toml`, so that the tests would use `library.db`, the
file that holds your own data:

{{seen "testdb"}}

The client refuses. A test empties its database first, and the engine only does that to a name that says
`test`, or to a database in memory.

## Starting the next feature

You do not have to write the files by hand:

{{seen "feature"}}

It makes a working feature with its layout and tests, adds it to `app.py`, and says what is left to you.

## Modules

Everything beyond routes and types is a module: the database, SQLite, login, jobs, mail, AI and many more.
`vector2 install NAME` installs one, adds it to `pyproject.toml` with its checksum and names it in
`vector.toml`. `vector2 remove NAME` undoes it, and `vector2 list` shows what there is. Install a module only
in this way: a package of a similar name on the public index is not from this project. A module that is not
in `use` is not loaded and costs nothing.

## When not to split

Features and contracts cost files and words. For a script, a prototype or a service with one subject, one
`app.py` is right. Split when two parts change for different reasons, or when different people own them.
`[shape] kind = "monolith"` in the settings switches the border rules off.

## What it costs

A contract has to be written and kept. A call across a border is more work to follow than a plain function.
And the tests do not go over a real network: they do not show problems of certificates or of proxies. Test
those against a running server.

## Summary

- A feature is a folder with one subject; inside it the imports go one way.
- Features talk through `api.py` and `@contract`, and name what they need.
- `vector2 check` finds broken borders and circles.
- The `testing` module runs the app in the test process, with callers you make and a database with `test` in
  its name.
- `vector2 new feature` starts a feature, and `vector2 install` adds a module.

Chapter 11 builds a booking desk with all that you have read.
