A request should be answered quickly. Some of the work that it causes is slow or may fail for reasons that
have nothing to do with the request: a label printer that is off, a mail server that is busy, a payment that
needs three steps. Such work should happen after the answer, survive a restart and be tried again.

This chapter shows the tools for it: jobs, schedules, events, batches, sagas and locks.

Install: `vector2 install db sqlite jobs events locks`.

## The app

Parcels. An order is packed and labelled, the shop is told, a purchase has two steps, and a line is written
into a log table so that a request can show what happened.

{{file app/vector.toml}}

{{file app/model.py}}

{{file app/log.py}}

{{file app/work.py}}

{{file app/app.py}}

{{seen "check"}}

## Jobs

`@job` makes a method that runs later. `await self.pack.later(order)` stores the work in the transaction of
the command: if the command fails, there is no job. Any worker may pick it up.

`retries=2` means that a failed job is tried again, after about one and two seconds, and then it is **dead**.
Dead jobs are kept for 30 days until somebody looks.

A job runs **at least once**. A worker can die after the work and before it is marked done, and then it runs
again. Write jobs so that a second run does no harm: use `job_id()` as the key towards other systems, or
note what you did.

## Schedules

`@job(every="1s", misfire="skip")` runs by itself. A schedule also takes a `cron` line and a time zone. With
several workers each time still runs once. It has no caller, so it may not use tables of a tenant.

## Events

`Placed` is marked `@event(durable=True)`. `await self.placed(Placed(order))` stores it with the data, and
every `@listen` method gets it, each with its own retries. The sender does not know who listens. That is
the difference from a job: a job says "do this", an event says "this happened". No route asks for `Notices`,
so the app names it in `provide=[Notices]`; without that the listener would never run.

## Batches

`batch([...], then=...)` stores many jobs at once, and one more job when all have ended. The `then` method
gets a summary with the number done and dead.

## Sagas

Buying has two steps that cannot be one transaction, because one of them talks to another system. A saga is a
class with `@step` methods that run in order. Each names an `undo`. When a later step is dead, the undos of
the earlier ones run. `undo=None` says that a step cannot be taken back.

Now make the calls:

{{seen "place"}}

{{seen "labels"}}

{{seen "buy"}}

{{seen "buy-bad"}}

Each returns at once, with an id or the number. Wait a moment, then read the log:

{{seen "log"}}

The shop was told, order 7 was packed, stock was reserved for both purchases, 8 was charged. Order 9 had no
money, and its reservation was released. The batch of one label ended with one dead job. The `tick` lines come
from the schedule; how many there are depends on how long you waited.

The dead jobs:

{{seen "dead"}}

The list shows the class of the last error and not its text, because the text may hold personal data. The
text and the traceback are in the log. `vector2 jobs retry ID` runs one again.

## Three mistakes

**Adding a job in a read.** A `@query` only reads, and a job is a write:

{{file app_query/app.py lines=11-17}}

{{seen "query"}}

`check` does not see it. The request fails with `internal error`, and the server log says
`Orders.pack.later is not allowed in a @query, which only reads. Use a @command.` Call each route once before
you trust it.

**A step without `undo`.** This one is caught when the app is loaded:

{{seen "undo"}}

Write `undo="..."` or `undo=None` for every step. The message is Python's own, which says which argument is
missing.

**A listener that nobody names.** `Notices` has a `@listen` method, but no route asks for the class. Here the
line `provide=[Notices]` is gone:

{{file app_unnamed/app.py}}

{{seen "unnamed"}}

Before this rule the listener never ran, and nothing told you. Name every such class in `App(..., provide=[...])`
or in the `Feature` of its folder: those with `@listen`, a `@job` with a schedule, `@webhook`, `@on_message`,
`@person_export` or `@person_erase`. `vector2 run` refuses to start in the same way.

## Locks

A lock lets one caller at a time do something, over all workers. `@command(lock="name")` does it for a
whole command in the database (chapter 7). For long work that is not one transaction, the module `locks` gives
a lease:

{{file app_lock/app.py}}

The second program sends two requests, a fifth of a second apart:

{{file app_lock/twice.py lines=14-26}}

{{seen "lock"}}

The first got the lease and a fence number. The second waited one second, gave up and got 409. A lease ends
after `seconds` if nobody renews it, and it is renewed while your block runs. The fence number grows with each
new holder: a system that you write to should refuse a number smaller than the last one it saw, because a
process that was paused for long may still think that it holds the lock.

## When not to use these

Work that the client needs in the answer belongs in the request. A job costs a row in the database and a
delay of up to the poll time. A saga is much more to write than one transaction: use it only when the steps
cannot share one. A lock that everybody waits for makes your service serial; prefer a unique rule or a
`check` in the write (chapter 11).

## What it costs

The database holds the queue, so a very large number of jobs is a large number of writes. Every job must be
safe to run twice, which is extra design.

## Summary

- `@job` and `later` run work after the command commits; dead jobs stay to be seen.
- Schedules run without a caller. Events tell others what happened.
- Batches run a `then` job at the end. Sagas take back earlier steps.
- A lock or a lease makes something happen one at a time.
