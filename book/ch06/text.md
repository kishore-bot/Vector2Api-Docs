A handler needs things: a connection to a mail server, the settings of the app, an object that holds the
rules of your business. Somebody has to create each of them, in the right order, once or for each request,
and close it again at the end. If every handler does it itself, the code is repeated and the closing is
forgotten. If one global object holds them, tests cannot replace anything.

Dependency injection moves that work to the engine. You say what a class needs by naming the type. The engine
finds out who can provide it, creates it in the right order, hands it over and cleans it up.

## An app that sends reminders

The settings are in `vector.toml`:

{{file app/vector.toml}}

The mail part, in a file of its own:

{{file app/mail.py}}

And the app:

{{file app/app.py}}

## Who makes what

Three words say that the engine may make an object:

- `@unit` for classes with routes;
- `@service` for a class with the rules of your business, and `@repo` for one with database functions
  (chapter 7);
- `@provider` for anything else: a class, or a function whose return type says what it makes.

A class asks for another one by writing its type in the class body: `reminders: Reminders`. That is all.
There is no list of providers to keep, and no call that creates them.

`Mail` is a `Protocol`, which only says what methods a mail sender has. `@provider(gives=Mail)` says that
`PrintedMail` is one. The class that asks for `Mail` does not know which one it gets.

## How long an object lives

By default one object is made for the whole app. `scope="request"` makes one for each request. Here `Visit`
collects what happened during this request. A handler asks for it as a parameter, with `Inject[Visit]`: the
client never sends it.

A provider function that uses `yield` can clean up: the code after `yield` runs when the app stops, or at the
end of the request for a request provider. `outbox` opens a box at the start and reports at the stop.

## Settings as a class

`@settings("reminders")` fills `Config` from the table `[reminders]`. It is an ordinary dataclass that you ask
for by type, with the same rules as a request body. A wrong value stops the app before it serves anyone.

{{seen "check"}}

Send a reminder with three tasks:

{{seen "send"}}

`per_message` is 2, so the third task was not sent. The mails that were "sent":

{{seen "sent"}}

Stop the server with Ctrl+C and look at the whole output:

{{seen "server"}}

The box was opened before the first request, and closed when the app stopped.

To see where a value of the settings comes from, ask:

{{seen "config"}}

## A different provider for each flavor

`PrintedMail` is marked `flavor=("dev", "uat")`. It exists in those two flavors only. In `release` a real
mail sender would take its place. Here there is none yet:

{{seen "release"}}

The second message is the point: `Mail` has no provider in this flavor, and the app does not start there. (The
first message is about the certificate that a release needs.) A plain `vector2 check` looked only at the
`dev` wiring, so check each flavor that you deploy.

## Three mistakes, on purpose

Two classes that need each other. Somebody adds a `History` that wants the reminders, and `Reminders` wants
the history:

{{file app_circle/app.py lines=21-36}}

{{seen "circle"}}

Neither object can be made first. The message names the circle and suggests how to cut it.

Next, a shared object asks for something that lives for one request:

{{file app_scope/app.py lines=21-25}}

{{seen "scope"}}

`Reminders` is one object for all requests. If it kept one `Visit`, one user would see the data of another.
The repair is the one that the app already uses: take `Visit` as a parameter of the handler.

And a wrong setting. The file says `per_message = 0`:

{{file app_settings/vector.toml lines=7-9}}

{{seen "settings"}}

## Replacing a provider in a test

A test can put a fake in the place of a provider: `App(Outgoing, replace=[FakeMail])`, where `FakeMail` is a
subclass of the class that it replaces. Chapter 10 shows this in a test.

## When not to use injection

Not every object needs the engine. A value object, a small helper function or a calculation without state is
best written as normal Python: import it and call it. Make something a provider when it has a lifetime, needs
settings or other objects, or must be replaceable in a test.

## What it costs

You cannot see, from the call site, who creates an object and when. The order is decided by the engine. The
price is paid once, at the start, and the errors above are the part you get back: a wiring mistake is found
before the first request.

## Summary

- Ask for an object by its type in the class body, or with `Inject[...]` in a handler.
- `@provider`, `@service`, `@repo` and `@unit` mark what the engine may make.
- One object per app is the default; `scope="request"` gives one per request, and `yield` cleans up.
- `@settings` turns a table of `vector.toml` into a class.
- `gives=` and `flavor=` choose an implementation.
- Circles, missing providers, wrong scopes and wrong settings are reported at the start.
