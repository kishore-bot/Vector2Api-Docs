A web service has a lot of work that is the same in every project. Something must listen on a port, read
requests, find the code that belongs to a path, check what was sent, and write an answer with the right
status and headers. None of that is the reason you write the service. Vector2API does that work in its
engine, and you write the rest in Python.

In this chapter you install it, write a first app of two small files, see what happens when the app has a
mistake, and let the tool make a project for you.

## Install

Make an empty folder, open a terminal in it, and run these commands:

{{seen "install"}}

The first line makes a virtual environment with Python 3.15, and the second one activates it. The third
installs the engine. The exact version matters: `2.0.0b2` is a test version, and without the number uv and
pip install an older release that works in another way. The last line shows that the program `vector2` is
there. Everything else in this book is done with it.

## The first app

An app is a folder with two files. Make a folder `hello` and put both in it.

The first file holds the settings:

{{file app/vector.toml}}

`name` is the name of your app. `http_tcp = true` needs a word more. The server speaks HTTP/3 by default,
which travels over UDP, and most tools, `curl` among them, expect TCP. With this line the server also
answers HTTP/1.1 and HTTP/2 over TCP. Browsers and `curl` reach it that way.

The second file is the program:

{{file app/app.py}}

Read it from the bottom. `App(Greetings)` is the whole application: you give it the classes that answer
requests. There is no list of routes anywhere, because the routes follow from the classes.

- `@unit` marks a class whose methods can be called over HTTP. Its path is its name in lower case:
  `Greetings` is `/greetings`.
- `@query` marks a method that reads. It answers `GET`. The method name is the last part of the path, so
  `hello` is `/greetings/hello`. A method that writes gets `@command` instead, which answers `POST`.
- `public=True` means that anybody may call it, without signing in. This is not the default. The next
  section shows what happens without it.
- `-> Hello` says what comes back. `Hello` is a dataclass, and its fields become the fields of the JSON
  answer. The engine reads this annotation, so it is not a comment for your editor only.
- `greet` takes `name: str`. A parameter of a method that reads comes from the query string:
  `/greetings/greet?name=Ann`.

## Check it before you run it

In the folder `hello`, run:

{{seen "check"}}

`check` imports your app and looks at it without opening a port or a database. It prints one line for each
route: the method of HTTP, the path, and the Python method behind it. Then `ok`. The lines that start with
the file name and `info` are not errors. They point at the two methods that you opened to everybody, so that
you can see that you meant it.

Importing a module runs its code. Check only code that you trust.

## Two mistakes, on purpose

Suppose you write the decorator without `public=True`:

{{file app_private/app.py}}

You might expect a route that anybody can call, as in many frameworks. Here it is the opposite:

{{seen "check-private"}}

A method that does not say who may call it needs a caller whom the app knows. This app has no way to know
anybody: no accounts, no tokens. So the route could never be used, and the engine says so instead of
serving it. The repair is what the message proposes. For a route that everybody may call, write
`public=True`. For a route that is not for everybody, give the app a way to know its callers, which
chapter 9 does.

The reason for this rule is the other possible mistake. If a route were open unless you closed it, a
forgotten word would publish your data, and nothing would tell you. With this rule a forgotten word can
only close a route, never open one.

The second mistake is a method that does not say what it returns:

{{file app_noreturn/app.py}}

{{seen "check-noreturn"}}

The message names the file, the line and the method. The engine needs the return type, because it sends
out only what that type names. A function that returns a dictionary or an unnamed value could send any
field you happen to have, a password hash included. The repair is `-> str`, or better a dataclass, as
`Hello` above.

Both mistakes are found when the app is loaded, not when a user sends the first request. The price is that
you write the types and the access rule for every method, also in a small script.

## Run it

Go back to the good app and start the development server:

{{seen "dev"}}

It keeps running. Leave this terminal open, and use a second one for the requests. The address starts with
`https`, and there is no certificate that a browser trusts on your computer, so `dev` makes its own in a
folder `.vector` beside `app.py`. That is why `curl` needs `-k`, which means: accept this certificate. Do
not put the folder `.vector` into version control. The default port is 8443; `vector2 dev --port 9000`
takes another one.

{{seen "hello"}}

{{seen "greet"}}

The answer of `greet` uses the text from the query string. Now leave it out:

{{seen "greet-missing"}}

Your method was not called: there is no value for `name` that it could be called with. The engine answered
with status 422 and said which field is wrong and why. `in` says where the field belongs, here the query
string, and `rule` is a fixed word that a client program can act on. You wrote no line of code for this.
Chapter 5 shows how to add rules of your own, such as a shortest length.

Two more answers that you did not write. The first request uses the right path with the wrong method, the
second a path that nothing serves:

{{seen "post"}}

{{seen "nowhere"}}

Every error of the engine has the same form: an object `error` with a `code` and a `message`.

When you save a `.py` or `.toml` file, `dev` loads the app again. If the new code has a mistake, or a start
hook of the new version fails, the old version keeps running and the terminal shows what is wrong. Two things
leave nothing serving until your next change: the last step, which opens the port and starts the jobs, and a
hook marked `alone=True` (below) when it fails.

`@on_start` of the new version runs while the old one still serves. A hook that must not run twice at once,
such as one that opens a port of its own, or whose stop undoes its start, says so with `@on_start(alone=True)`.
The old version then stops first. One such hook is enough for the whole app. More in [dev.md](dev.md).

Stop the server with Ctrl+C.

## A project made for you

For a real project you do not want to write the files by hand. Run this beside the folder `hello`:

{{seen "new"}}

It makes a folder `shop` with its own `.venv` and puts the engine into it. It needs the network, because
it also installs two modules that the app uses only while you develop, from the release on GitHub. The
lines after `left to do` are for later: a real server needs a certificate of its own, and the container
file is for chapter 20.

Then look at the new app:

{{seen "shop-check"}}

The first file is small:

{{file app_shop/app.py}}

`greetings` is not a class but a feature: a folder with everything that belongs to one subject. Its file
`__init__.py` says which classes it has:

{{file app_shop/features/greetings/__init__.py}}

The class that answers requests is in `unit.py`:

{{file app_shop/features/greetings/unit.py}}

It does not compute anything. It asks for a `GreetingsService` by naming its type in the class body, and
the engine makes one and puts it there. The service holds the rules:

{{file app_shop/features/greetings/service.py}}

For one route this split looks like too much. It pays off when a project has many features: the paths and
the access rules stand in one place, the rules of your business in another, and you can test the second
without a server. Chapter 6 explains how the engine hands out these objects. Among the other files are a
test for this feature, and `AGENTS.md`, which tells coding assistants the rules of the project.

You can also send one request without a server. The tool starts the app for this one call:

{{seen "shop-call"}}

## When not to use `dev`

`vector2 dev` is for your own computer. It makes its own certificate, reloads on every save and accepts
things that a server on the internet must not accept. A server runs with `vector2 run`, which by default
uses the flavor `release` and needs a real certificate. Chapter 20 is about that.

## Summary

- `vector2` is installed with uv, with the exact version number.
- An app is `App(...)` with classes marked `@unit`, and a `vector.toml`.
- `@query` answers `GET` and `@command` answers `POST`. The path follows from the class and method names.
- A route is closed unless you open it with `public=True`, and every method states what it returns. Both
  are checked when the app is loaded.
- `vector2 check` finds mistakes without a server. `vector2 dev` serves and reloads while you work.
- The engine checks the input and answers 422, 405 and 404 by itself.
- `vector2 new` makes a project with a feature folder, a service and a test.

Next is chapter 2, a project: a link shortener that stores its links in SQLite.
