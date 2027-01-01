This is the chapter that makes the rest of the book easier. It explains one idea: **your Python code
declares what the application is, and the engine does the work of each request.** Once that is clear, the
rules of the earlier chapters stop looking arbitrary. A function with `@db` that you may not write as normal
Python, a return type that filters the answer, a mistake that is reported at the start: all of them follow
from it.

## Two programs in one

When you run `vector2 dev`, one process starts. It holds the Python interpreter with your code, and beside
it the engine, a program written in Rust that is loaded into Python as a library. The engine has the network,
the table of routes, the checks and the answers. Your classes describe what should happen, and your methods
hold the part that only you can write.

Parts that an app does not always need, such as the database or a mail sender, are modules: separate
compiled libraries that the engine loads when `vector.toml` names them.

## What happens at the start

Before the first request, the engine reads your app once:

- every `@unit` and its methods, with their paths, methods and types;
- every class that a unit asks for, and the classes that those ask for;
- the body of every `@db` function, which becomes a plan;
- who may call each route.

After that it does not look at the Python source again. This is why so many mistakes are reported when the
app is loaded: everything the engine needs to know is known then. It is also why nothing is added later, by
code that runs during a request.

## The app of this chapter

A notes app with two reads. One of them only passes on the database row, and the other changes it:

{{file app/app.py}}

{{seen "check"}}

`vector2 explain` shows what the engine made of it, without starting a server:

{{seen "explain"}}

Look at the part called `routes`. `GET /notes/{id}` is answered **without Python**. The other two are
answered **through Python**, and the reason is given: their body is not only one call that passes on the
parameters. `loud` changes the result. `add` looks like one call, but it takes `text` out of `new` first: the
engine hands parameters on as they came, and does not reach into them.

## The way of one request

Follow `GET /notes/1`.

1. The network part of the engine reads the request, over HTTP/1.1, HTTP/2 or HTTP/3.
2. It finds the route. An unknown path is a 404, and a method that the path does not have is a 405.
3. It checks who is calling and whether they may: a missing or bad token is a 401, a missing permission is
   a 403. Then the limits, and the values in the path and the query. A request that fails here is answered at
   once, and none of your Python runs for it.
4. Because `one` only passes on `repo.one(id)`, the engine already knows what the method would do. It sends
   the database call itself, and the database module returns finished JSON. The answer goes out.

Your method was never called. Its three lines were a description of which database function to run.

Now follow `GET /notes/1/loud`. Steps 1 to 3 are the same. Then the engine puts the work into a queue for
the Python thread. That thread runs your method. The `await self.repo.one(id)` inside goes back to the
database module and the result returns to your code. You change the text, return a `NoteOut`, and the engine
writes it as JSON.

{{seen "add"}}

{{seen "one"}}

{{seen "loud"}}

The checks of step 3 happen in Rust for both. A bad value or a missing row never reach your code in a
different way:

{{seen "none"}}

{{seen "bad"}}

## Why the split matters

Python runs one piece of Python code at a time in a process, because of a lock called the GIL. The part of
the engine that reads requests and writes answers does not take that lock. So while your method is busy,
the network is still read, checks are still done and a route without Python is still answered. A route that
needs Python waits for the Python thread, which runs your `async` methods one step at a time.

To use more than one processor core for Python, run several workers, each a process of its own.

## A small change with a big effect

Add one line to `one`:

{{file app_print/app.py lines=43-45}}

{{seen "explain-print"}}

Now all three routes go through Python. Nothing is wrong: the method does something that the engine cannot
do, so it has to run. But one line turned a request that never touched Python into one that waits for it.
`explain` is the place to look when you want to know.

Do not write odd code to stay without Python. A clear method that needs Python is better than a trick.
Think about it for routes that are called very often.

## Mistakes the engine finds at the start

A `@db` body looks like Python, but it is read as a description. Somebody writes a condition, as they would
in any function:

{{file app_if/app.py lines=25-30}}

{{seen "if"}}

The message says what to do instead. A branch cannot be part of a plan, because the plan is made once,
before any value exists. Keep the decision in a method of the unit, which is real Python, and call the
database functions from it.

The same happens for a method of a string:

{{file app_upper/app.py lines=25-27}}

{{seen "upper"}}

At the time the engine reads this, `text` is not a string. It stands for "the value that will come later",
and a plan has no word for upper case. Do it before the call:
`await self.repo.create(new.text.upper())`.

A third mistake is to ask for a class that nobody provides. Here the line `@repo` is missing:

{{file app_missing/app.py lines=22-26}}

{{seen "missing"}}

The engine must make `NoteRepo` for the unit, and it makes only classes that are marked. It does not guess.

## What you give up

The idea is not free.

- A `@db` function is not Python. No `if`, no loop, no string methods, no `print` inside it. You learn a small
  set of words, and you use them or write the logic in the route.
- You cannot set a breakpoint in a route that the engine answers without Python, or in the checks before
  your method. A debugger stops only where Python runs.
- The order of the checks is fixed. You cannot put your own code between "find the route" and "check the
  token" as you can with middleware in many frameworks.
- What the app is must be known at the start. Routes or rules that are made from data at run time are not
  possible this way.
- When the engine refuses something, you read its message and change your code; you cannot patch the engine
  in Python.

In return, many things that you would otherwise write and test in each route are done in one place, the same
way for every route.

## When this is the wrong tool

If your service is mostly calculation in Python, with very few routes and little checking, the engine has
little to take off your hands. And when a route needs to look at raw bytes or stream in its own way, you step
out of the typed path with `@raw` and take on the checking yourself.

## Summary

- Python declares; the engine, written in Rust, does the work of a request.
- The app is read once at the start. Mistakes in it are found then.
- A request passes route, method, caller, permission, limits and values before your code.
- A method that only passes on one database call is answered without Python. `vector2 explain` says which.
- `@db` bodies are descriptions, not running code.

Chapter 5 looks at the first of these checks in detail: how types become rules for input.
