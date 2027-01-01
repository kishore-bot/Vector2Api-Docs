The last project puts the book together. A helpdesk that many companies use: customers open tickets, staff
answer and close them, everybody sees changes as they happen, and an AI helper can list and close tickets. Two
companies must never see each other, and the helper must never do more than the person who asks it.

Nothing here is new. Each part was explained in an earlier chapter: features and tests (chapter 10), tables and
pages (chapter 7), permissions and tenants (chapter 9), errors (chapter 8), live updates (chapter 14), agents
(chapter 18).

Install: `vector2 install db sqlite jobs ai agents testing`, and `uv pip install pytest`.

## The settings and the app

{{file app/vector.toml}}

{{file app/app.py}}

Two companies, `acme` and `globex`. Ann is a customer of Acme: she may read and open tickets. Sam is staff of
Acme and may also work on them. Eve is staff of Globex.

## The feature

{{file app/features/tickets/__init__.py}}

{{file app/features/tickets/model.py}}

{{file app/features/tickets/dto.py}}

A ticket with its comments names a column of a table, so it stands apart from the DTOs:

{{file app/features/tickets/views.py}}

{{file app/features/tickets/events.py}}

{{file app/features/tickets/repo.py}}

`close` locks the ticket, checks that it is still open and then writes, in one transaction (chapter 8). Two
people who close at the same time get one success and one 409.

{{file app/features/tickets/unit.py}}

Each change sends an event; `live` gives the company's events to anyone who may read. The permissions differ:
opening and commenting needs `tickets:open`, closing needs `tickets:work`.

{{file app/features/tickets/helper.py}}

The helper has two tools: listing, which only reads, and closing, which writes and so waits for a yes.

{{seen "check"}}

## A mistake on the way

The first version of this chapter kept `TicketFull` in `dto.py`. `check` said:

{{seen "dto"}}

The layout says which file may import which: `dto.py` depends on nothing. A class that names a table moves to a
file of its own.

## The tests

{{file app/test_tickets.py}}

Three things that must never break: a company cannot see or change another's ticket, a customer cannot close,
and a ticket is closed once.

{{seen "tests"}}

## Running it

The model is a stand-in on this computer, as in chapter 18:

{{file app/fake_model.py lines=9-24}}

Ann opens a ticket:

{{seen "open"}}

Sam watches the live stream while Ann comments:

{{seen "live"}}

Eve watches too, from the other company, while Ann comments again:

{{seen "eve-live"}}

Nothing reaches her. Sam reads the ticket with its comments:

{{seen "one"}}

Now the refusals that matter. Eve asks for the ticket by its number, and then tries to close it:

{{seen "eve-one"}}

{{seen "eve-close"}}

For her the ticket does not exist. Ann, a customer, may not close:

{{seen "ann-close"}}

## The helper

Eve asks the helper for the tickets:

{{seen "eve-helper"}}

The tool ran as Eve, so it saw her company only, and found nothing. Sam asks the same:

{{seen "sam-helper"}}

Ann asks the helper to close her ticket:

{{seen "ann-helper"}}

The closing tool was not offered to the model, because Ann may not use it. Sam asks for the same, and gives a
yes to exactly that call:

{{file app/approve.py lines=21-25}}

{{seen "approve"}}

{{seen "closed"}}

## What to add before you sell it

Real logins (`login` or `oidc`) in place of the fixed tokens; PostgreSQL in place of SQLite; mails to the
customer through a job; rate limits on the helper; durable events with the module `events` when you run several
workers; and a release with secrets and a certificate (chapter 20). A real model needs its key, limits per
tenant, and tests with evals.

## When not to build your own

If you only need tickets, a finished product is cheaper than code that you maintain. Build it when the tickets
are part of something of yours.

## Summary

- Tenant tables keep companies apart in every route, and in the agent's tools.
- Permissions decide which person may use which route and tool.
- Writes by an agent wait for a yes.
- Events bring changes to the people of the same company.
- Tests hold the rules that must never break.
