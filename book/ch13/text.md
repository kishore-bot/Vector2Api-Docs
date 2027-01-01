A server does many things at once: while one request waits for a database, another can be answered. That only
works when the code lets go of the thread while it waits. One slow line in the wrong place stops everyone.
This chapter shows how to wait for several things together, how to move slow work aside, and what happens
when there is too much of it.

## The app

{{file app/app.py}}

The settings are small, and set two limits on purpose, so that you can see them:

{{file app/vector.toml}}

{{seen "check"}}

## async in one paragraph

Your `async def` handlers run on one thread, as steps of one event loop. At each `await` of something that
takes time, the loop moves on to another request. `async` does not make anything faster; it lets many
waiting requests share one thread. A plain `def` handler, or a blocking call inside an `async def`, does not
let go.

## Several reads at once

The app asks two other systems, each taking a second. One after the other, then together:

{{file app/timing.py lines=29-31}}

{{seen "together"}}

`together` runs the reads side by side and gives the results in the order written. The first error cancels the
others and is raised as it is. `seconds=2` is one time limit for all. It takes the reads of contracts and the
`@db` reads; a write is refused, because it would stay when another call fails. When one read needs the result
of another, `scope` starts them inside a block, as [together.md](together.md) shows.

## Slow plain code

Now a method that waits without `await`. `time.sleep` stands for a file, or a library without `async`. The
program asks for `/work/ping` while the slow route runs:

{{seen "beside"}}

While `wrong` slept, `ping` could not be answered: both requests share the thread. `right` does the same
waiting inside a method marked `@on(blocking)`, in a thread of its own, and `ping` is answered at once.

The server tells you when code holds everything up. Its log names the method and the line:

{{seen "server"}}

There are two pools:

- `@on(blocking)` for what waits: files, libraries without `async`, `time.sleep`. By default 32 threads.
- `@on(cpu)` for what calculates: a large table, a picture. By default one thread for each core.

A `@on` method is a normal `def`, and nothing inside it can be awaited: no database, no module. Ask first, in
the `async def`, and hand the values over. Calculating in plain Python still uses one core at a time in one
process. For more, run more workers (`[server] workers`).

## Too much work

The settings allow two blocking threads and three seconds for a request. Thirty requests arrive together:

{{file app/timing.py lines=39-43}}

{{seen "many"}}

The two threads run one call each second. Sixteen more may wait, which is eight for each thread. The
remaining twelve are refused at once with 503. Of the sixteen that waited, only some got a turn inside three
seconds; the rest ran out of time and got 504. A client that gets 503 may try again later.

Without limits the queue would grow until the server ran out of memory, and every client would wait
longer. Refusing early is better.

## A request that takes too long

{{seen "forever"}}

After `request_deadline` seconds the engine answers 504 and cancels the task. Cancelling works at an
`await`: your code gets an exception there and can clean up with `try` and `finally`. A thread cannot be
stopped: a `@on` method that runs goes on to its end, although nobody waits for it.

## A mistake: marking an async method

Somebody moves a method "to the thread pool" and keeps it `async`:

{{file app_asyncdef/app.py lines=5-9}}

{{seen "asyncdef"}}

A coroutine needs the event loop to run; it cannot be handed to a thread. Mark only plain methods.

## When not to use these

`together` is for reads that do not depend on each other. For one read, just await it. A thread pool is not a
way to make Python faster: it only keeps the others moving. Work that takes minutes does not belong in a
request at all: store a job (chapter 12) and answer.

## What it costs

A pool has a fixed size. Each call moved to a thread costs a handover. Two calls may run at the same moment,
so an object that both change needs a lock of Python.

## Summary

- `await` lets go of the thread; a blocking call does not.
- `together` and `scope` run independent reads at the same time.
- `@on(blocking)` for waiting, `@on(cpu)` for calculating.
- Full queues answer 503, long requests 504; both protect the server.
