Speed is not a property that a framework gives to your app. Each request costs something: reading it,
checking it, running your code, asking the database, writing the answer. The way to make a service fast is to
find out where the time goes and remove what is not needed. This chapter shows what a request costs here, what
helps, and how to measure without fooling yourself.

## The app

Votes are cast and counted. Counting is cached, and there is one route that only calculates.

{{file app/app.py}}

{{file app/vector.toml}}

{{seen "check"}}

{{seen "vote"}}

## What one request costs

Three things decide most of it. Does the route need Python? Does it ask the database? Is the answer ready in
memory?

{{seen "explain"}}

`GET /poll` only passes on a database call, so it is answered without Python (chapter 4). The other two run
your method. `/poll/slow` also calculates for a while, and Python can calculate only one thing at a time in a
process.

## Measuring

A first program, on the computer on which this book was written (an Intel i7-11800H with Linux in WSL, busy
with other work). The figures are one run; take the order of size, not the digits.

{{file app/measure.py}}

{{seen "measure"}}

Three lessons are in these three lines.

1. The **first** request costs more than the ones after it. It finds things cold: the connection, the
   database, the caches. A measurement of one request says little.
2. A **new connection** for each request spends most of the time on setting up TLS. A browser keeps the
   connection; a test program that does not measures something else.
3. With a kept connection the request itself is a fraction of a millisecond here. A route that does more work
   takes longer; measure yours.

## A cache

`@cached(seconds=5)` above `@db` keeps the answer in the memory of the worker. A write of the same app to the
table clears it at once. A write that the app does not see is another matter. This program writes to the
database file directly:

{{file app/outside.py}}

{{seen "outside"}}

{{seen "stale"}}

The app still answers with the old number. After the five seconds:

{{seen "fresh"}}

A write through the app is seen at once:

{{seen "own"}}

{{seen "own-read"}}

## A mistake: a cache as the truth

A cache answers with what was true a moment ago. Cache a tally, a list of products or a page of news. Do not
cache a balance before a payment, the free seats before a booking, or anything where a decision follows from
the number; decide inside the write (chapter 8). And remember that a write of **another worker** is seen only
after `seconds`, because each worker has its own memory. A shared cache on a Redis server clears all of them:
[cache.md](cache.md).

## More than one database server

Reads that may be a little old can go to a read copy (`replicas`, [replicas.md](replicas.md)). The same rule
applies: a read copy is behind by a moment.

## Finding the slow part

When a route is slow, measure before you change it. The module `profiler` samples one running worker and
lists the functions that use the most processor time: [profiler.md](profiler.md). It is not run here. The
server log also names code that holds up all requests (chapter 13).

Rules for a measurement that you can trust:

- Change one thing, then measure again with the same program.
- Measure on a quiet computer, several times, and keep all runs.
- Warm up before you count, and keep connections as your clients do.
- Compare only what does the same work: same data, same checks, same lock.
- A result that you did not expect is most often a mistake of the measurement.

For comparisons with other frameworks see the page [Performance](performance.md). Its table, measured on
29 December 2026, also says where this engine loses. Those numbers belong to that run, that computer and that
app; yours will differ.

## When not to optimise

Most services spend their time waiting for the database or another system, not in the framework. An index on
a column that you filter by, or asking for fewer rows, is usually worth more than any change to the code of
the server. Do not make code harder to read to save time that nobody measured.

## What it costs

A cache costs memory and correctness for a while. More workers cost memory. Every trick is something to
remember when the code changes.

## Summary

- The cost of a request depends mostly on whether it needs Python and the database.
- First requests and new connections distort measurements.
- `@cached` clears on writes of the app, not on others.
- Measure, change one thing, measure again.
