Your service does not live alone. It asks an exchange rate from another company, sends a mail, tells a user
on the channel they chose, takes a signed message from a payment provider. Each of these can be slow, can
fail and can leak. This chapter shows the modules for them, and above all how to test them without a
network.

Install: `vector2 install db sqlite jobs http mail notify testing`, and `uv pip install pytest`.

## The app

A shop takes an order in another currency. It asks a rates service for the price, and tells the user.

{{file app/vector.toml}}

{{file app/app.py}}

{{seen "check"}}

## Calling another service

`[http.rates]` is a **profile**: the address of one service and its limits. A class of `Http` with
`entry = "rates"` uses it. `get(..., answer=Rate)` reads the answer into a dataclass: fields that you do not
name are skipped, and a missing or wrong field raises `Unavailable`.

The profile keeps you from several mistakes. Only this base can be reached through it, and a path with `..`
is refused, so a value from a user cannot walk out of it. There is one time limit, and a limit on answer size
and calls at once. A token of your own is stored with `vector2 secrets` and never put into the address. The
token of your caller is never passed on.

The profile needs three lines in `vector.toml`: the address, and, for a token of your own, the login server
that gives it (`issuer`) and the name of this app there (`client_id`). The secret goes into `vector2 secrets`,
never into the file. The address for tokens comes from the login server itself, so `issuer` must be exactly
its text. The rules are in [http.md](http.md#your-app-signs-in-by-itself) and [oauth.md](oauth.md).

When the service says no, `Refused` is raised with the status. Caught, you turn it into your own answer; not
caught, your client gets 503.

## Telling the user

`notifier.send(user_id, kind, title, text, address=...)` stores the message in the command's transaction and
sends it after the commit, on the ways that the user chose. The default here is the site and mail. A message
on the site is a row that your web page shows. The mail goes out through a job, so a mail server that is down
does not break the order. Use `Mailer` directly (chapter 11) when there is one message and one way.

## Testing without a network

While a test client runs, nothing leaves the computer. The test says what the other service answers, and
reads what would have been sent:

{{file app/test_shop.py}}

`client.answer` gives the reply for one address; a call without an answer fails, which the last test shows.
Notifications send through jobs of their own, so the test waits a moment before it reads the mails.

{{seen "tests"}}

The second test is the important one: the rates service is down, the order is refused, and no mail is sent.
Test what happens when the other side fails; it will.

## A mistake: plain HTTP

Somebody changes the base to `http://` to try something:

{{file app_plain/vector.toml lines=17-18}}

{{seen "plain"}}

Plain HTTP shows what you send to everybody on the way. It is allowed only for an address of your own
computer. Use `https`.

## Webhooks and payments

A service that tells you something calls you. The module `webhooks` checks the signature and the time before
your method runs:

- mark a method `@webhook("/stripe", sender=Stripe)`;
- name the sender in `vector.toml` and store its secret;
- your method gets a typed event and never sees headers or bytes.

It also sends signed events to your customers. The module `payments` lets a client pay for one call with
HTTP 402. Neither is run in this chapter, since both need secrets of other companies; see
[webhooks.md](webhooks.md) and [payments.md](payments.md).

## When not to call out in a request

A call in a request makes your client wait for the other company. If your answer does not need the result,
store a job (chapter 12) and answer at once. And if the other side must happen only when your data is saved,
it must not be called inside the transaction: let a job or an event do it after the commit.

## What it costs

Every call out is a thing that can fail or be slow. Limits in the profile fail fast rather than queue. Each
retry of a write needs an idempotency key that the other side accepts.

## Summary

- A profile per service: base, limits, secret; typed answers.
- `notify` and `mail` send after the commit, through jobs.
- The test client fakes the other side and captures what is sent.
- Only `https` to other computers.
