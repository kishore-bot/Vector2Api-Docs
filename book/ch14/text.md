A normal request is one question and one answer. Many pages need more: a countdown, a list of orders that
fills while it is open, a number that changes when something is sold, a chat. Polling every second is
wasteful and late. This chapter shows four ways to send data as it happens.

Install nothing: streams and sessions are part of the engine.

## The app

{{file app/app.py}}

{{file app/vector.toml}}

{{seen "check"}}

## A stream

`@stream` is an `async def` with `yield`. Each value is sent as it is produced, as server-sent events when the
client asks for `text/event-stream` and otherwise as one JSON value on each line:

{{seen "countdown"}}

## Send and Flow

A unit that has `sold: Send[Sold]` sends events. A unit that has `sold: Flow[Sold]` reads them. Nothing is
connected by hand; the type says who sends and who reads. `Board.live` returns the flow, and the stream stays
open. In the next listings the stream runs while a second request sells an item:

{{seen "live"}}

Eve works for another company. Her stream stays open while Ann sells socks:

{{seen "eve"}}

She sees nothing. An event belongs to the tenant of the request that sent it, and only callers of that tenant
receive it. This holds without a line of code in `Board`.

An event leaves after the command that sent it has committed. `keep=0` means that a client that connects later
gets no old events. A `Send` and a `Flow` stay inside one process: with several workers use durable events
with the module `events` (chapter 12).

## Live state

A stream of events says what happened. Sometimes the client wants the result: how many items are sold. `@state`
computes a value and gives its readers a new one after each event:

{{file app/app.py lines=61-67}}

{{seen "totals"}}

The first line is the value now, the second comes after the sale. All readers of the same key share one
computation, so a hundred open pages do not mean a hundred queries. A state only reads. It keeps nothing after
the last reader leaves.

## A conversation: sessions

A stream sends one way. A `@session` talks both ways, over a WebSocket or WebTransport. WebSocket needs
`http_tcp = true`. `Session[Line, Echo]` says what comes in and what goes out, and both are checked.

A client in Python, with the library `websockets` (`uv pip install websockets`):

{{file app/chat.py}}

{{seen "chat"}}

The third message has a field that does not exist. The session ends with code 1007 and a reason that names the
field. Your method never sees a message of the wrong form.

## A mistake: yield in a plain method

{{file app_sync/app.py lines=7-10}}

{{seen "sync"}}

A plain function with `yield` would hold the thread while it produces values. Write `async def` and `await`
inside.

## When not to use these

An update that happens a few times a day does not need an open connection: let the client ask again, and send
`ETag` so that unchanged answers are cheap. A session keeps state in one process; if clients must find each
other over several workers, use events and `Flow`, or a broker. And a stream of a large report is better as a
file.

## What it costs

Each open stream or session takes a place of `[limits] max_live` (64 by default) and memory for as long as it
lives. A slow client is slowed down and not fed without end: the engine reads the next message only when your
code has taken the last one. Proxies in front of the server may cut long connections, so a client must be
ready to connect again.

## Summary

- `@stream` yields values; `Send` and `Flow` connect units by type, per tenant.
- `@state` keeps readers of a value up to date.
- `@session` talks both ways with typed messages.
- Sync generators are refused.
