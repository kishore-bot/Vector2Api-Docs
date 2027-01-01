Things go wrong in every service. Somebody asks for something that is not there, two people want the last
item, a service of another company does not answer, and your own code has a fault. Each case needs a different
answer. The client must learn what it can do about it, and must not learn how your system looks inside.

## The example

A small warehouse. Items are added, looked at and taken.

An error of your own is a class:

{{file app/errors.py}}

The database part:

{{file app/repo.py}}

And the routes:

{{file app/app.py}}

{{seen "check"}}

## Errors that you raise

The engine answers some errors by itself: a wrong type is a 422 and an unknown path a 404. For your own
rules there are classes: `NotFound`, `Conflict`, `Forbidden`, `Invalid`, `Unavailable`. Raise one and the
client gets its status and your message.

A subclass gives the error a code of its own, which a program can act on. `OutOfStock` is a `Conflict`, so it
answers 409, with the code `E_OUT_OF_STOCK`.

`errors=[OutOfStock]` on a route names the errors that it may raise, for the API description and for
`vector2 explain`.

`@on_error`, which comes below, sits on a class that no route asks for. `App(..., provide=[Faults])` tells
the app about such a class.

The database can refuse too. Adding the same name twice:

{{seen "add"}}

{{seen "again"}}

## A rule that belongs to the write

The last lamp must not be taken twice. A check in the route, such as reading the item and then changing it,
is not safe: two requests can both read 1 and both take it.

`take` puts the check in the same `@db` function as the write. `get(..., lock=True)` reads the row and keeps
others from changing it until the transaction ends. `check` refuses with your error when the condition is
false, and the transaction is undone. The second request waits for the first, then sees the new number.

## Sending a request again

A client sends a request and the network breaks before the answer arrives. Did the take happen? It cannot
know, and sending again may take twice.

`once=True` solves this. The client sends a key of its own in the header `Idempotency-Key`. The first time,
the command runs and its answer is stored with the writes. The same key again gets the same answer, and
nothing runs a second time.

{{seen "take"}}

{{seen "take-repeat"}}

Both answers say that one lamp is left. Only two were taken. A key used for a different request is refused:

{{seen "take-other"}}

Now take more than there is:

{{seen "too-many"}}

{{seen "left"}}

Nothing was changed.

## Errors that are not yours

The supplier of the warehouse is another system. When it fails, the client should hear that it can try again,
and not a message with an internal address. The handler raises a plain exception with whatever is useful for
you:

{{file app/app.py lines=49-52}}

and `@on_error` turns it into an answer:

{{file app/app.py lines=27-31}}

{{seen "order"}}

The client gets a 503 and `retry-after`, and your text. The address `10.0.0.7` is not in the answer. The
reason is in the log, which comes below.

## A fault in your code

`price` reads a dictionary and the key is not there. Nobody planned that:

{{seen "crash"}}

The client learns nothing but `internal error` and an id. The same id is in the log, with the traceback.
Everything that the server printed during these requests:

{{seen "server"}}

The log holds the traceback of both faults, the one that `@on_error` answered too. When somebody reports an
error with its id, you find the line.

## A mistake: raising the wrong class

It is natural to write this:

{{file app_value/app.py lines=6-8}}

A `ValueError` is Python's own, and the engine cannot know whether its text is meant for a client. So it is
treated as a fault:

{{seen "value"}}

The client never sees "not enough left". Raise `Conflict` or a subclass of it when the message is for the
client.

## A mistake found at the start

`once=True` needs a caller, because each key belongs to one caller:

{{file app_once/app.py}}

{{seen "once-public"}}

## When not to use these

A limit on how often a caller may call is a different tool: [rates.md](rates.md).

`once=True` costs a row in the database for each key. Use it where doing something twice is harmful: payments,
orders, bookings. A read needs none.

Do not turn every exception into a friendly message. A fault that looks like a normal answer is not noticed.
`@on_error` is for errors that you expect and can explain.

## Retrying

When the database cannot finish a write because two writers got in each other's way, the answer is 503 with
`Retry-After`, and the client can send it again. With a key, sending again is safe.

## Summary

- One shape for every error: `code` and `message`, and `fields` for wrong input.
- Raise `VectorError` classes for what the client may read; any other exception is a 500 with only an id.
- Rules about data belong in the `@db` function, with a lock when two requests may meet.
- `once=True` with `Idempotency-Key` makes repeating safe.
- `@on_error` turns foreign exceptions into answers; the reason stays in the log.
