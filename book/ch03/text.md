In the last chapter the routes appeared and did their job. This chapter says how a class becomes a set of
routes: which paths it serves, with which method, which status it answers, and what of your object leaves
the server. The example is a small bookshelf that keeps its books in memory.

## The problem

A web service is a table from a method and a path to a piece of code. Many frameworks make you write that
table, as decorators that each repeat a path, or as a list somewhere. Such a table drifts: the function is
renamed and the path is not, or two entries claim the same path and one of them silently wins.

In Vector2API you write classes, and the table follows from them. You say more only where the default does
not fit.

## The app

The data that goes in and out:

{{file app/dto.py}}

The books themselves live in a class marked `@service`. The engine makes one object of it and hands it to
whoever asks; chapter 6 explains how.

{{file app/shelf.py}}

Note the field `note`. The shelf knows it, and no client may ever see it.

The routes:

{{file app/app.py}}

## How the paths are made

A class marked `@unit` is a group of routes. Its path is its name in lower case, with a dash between words:
`Books` is `/books` and `ReadingList` is `/reading-list`. A method adds its own name: `count` is
`/reading-list/count`. `path=` on a method replaces that part, and `path="/"` means the path of the unit
itself, so `Books.all` answers at `/books`.

A part in braces, such as `{id}`, is filled from the path. The method needs a parameter with the same name,
and its type says what is accepted. Check the result:

{{seen "check"}}

## Reading and writing

`@query` is a read and answers `GET`. `@command` is a write and answers `POST`, unless `method=` says
`PUT`, `PATCH` or `DELETE`. The two words say more than the method of HTTP. A `@query` may only read, which
the last chapter showed; a `@command` runs its database calls as one transaction.

A method may be `def` or `async def`. Use `async def` when it waits for something, such as a database. A
plain `def` must return quickly: it runs on the same thread as the other requests, and while it works they
wait. `count` is short, so it is a plain `def`. Chapter 13 says what to do with code that is slow.

## Where a value comes from

The engine decides from the signature:

- a name that stands in the path, such as `id`, comes from the path;
- another simple value, such as `author` or `limit`, comes from the query string;
- a dataclass parameter, such as `new`, is the JSON body.

A value with a default may be left out. One without is required. The engine checks all of them before your
method runs.

## The status of an answer

A method that returns normally answers 200. `success=` changes that, and stays in the line above the method
where you can read it:

- `Created("/books/{id}")`: 201, and a `Location` header. The `{id}` is taken from the answer.
- `NoContent()`: 204 and no body. The method returns `None`.
- `Accepted()`: 202, for work that is not done yet.

Add a book, and then another:

{{seen "add"}}

{{seen "add2"}}

## Only what the type names leaves

`add` returns a `Book`, the object that the shelf keeps, which has a `note`. The method says
`-> BookOut`. Look at the answers above and at this one:

{{seen "one"}}

There is no `note`. The return type is a promise: only its fields are sent. This is the reason to write a
second class for what goes out, even when it looks like a copy of the first. A field that is added to `Book`
next year stays inside until somebody adds it to `BookOut` on purpose.

The rule works when your object has all the fields of the type with the same types. An object that lacks one
is a 500, and the log names the field.

## Filtering

{{seen "filter"}}

A value in the query string that does not fit its type is refused:

{{seen "limit"}}

## When something is not there

The shelf raises `NotFound`, and the client gets 404 with your text:

{{seen "missing"}}

Change a book and delete it:

{{seen "put"}}

{{seen "delete"}}

A method that the path does not support is refused:

{{seen "patch"}}

## Two mistakes, on purpose

The first is easy to make in a class that grows: two methods with the same path. Here somebody adds
`author`:

{{file app_clash/app.py lines=16-22}}

{{seen "check-clash"}}

Nothing is served until you decide. The second is a renamed parameter, where the path was forgotten:

{{file app_name/app.py lines=16-18}}

{{seen "check-name"}}

Both are found when the app is loaded, and the message points at the line.

## A trap that is not an error

What does `GET /books/all` give? There is no route `all`: `Books.all` answers at `/books`. But there is a
route `/books/{id}`:

{{seen "nothing"}}

The engine took `all` as an id and said that it is not a number. A fixed path wins over `{id}` when there is
one; when there is none, the word goes into the braces. The same happens to a typing mistake in a path, so
a 422 for a value that you did not mean to send often means that the path is wrong.

The last route shows that a method may answer with a plain value:

{{seen "count"}}

## When not to use these shapes

A `unit` fits routes that give and take data. Do not force other things into it. An answer that is a file,
a page of HTML or a redirect has its own return types (chapter 16). A body that you want as raw bytes has
`@raw`. A stream of values or a conversation over a socket is chapter 14. And when a route does nothing but
hand on to the database, it does not have to run in Python at all, which chapter 4 explains.

## What it costs

You give up choosing per route how things are read. The engine decides where each parameter comes from and
what an answer looks like. When that does not fit, for example a field that must come from a header, you say
so in the type: `Annotated[str, Header("X-Shop")]`. There are few such words, and you look them up once.

## Summary

- A `@unit` class is a group of routes; its path follows from its name.
- `@query` reads and answers `GET`; `@command` writes and answers `POST`, or the method that you name.
- The signature says where values come from and what is accepted.
- `success=` chooses status and headers.
- The return type is a filter: only its fields leave.
- Clashing paths and missing parameters stop the start.
