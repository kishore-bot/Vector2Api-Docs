This chapter builds a booking desk for meeting rooms. Several companies use it, and none of them may see
another. Two people will want the same room at the same hour, and only one may get it. Everybody who books
gets a mail. It uses what chapters 2 to 10 explained and two things that later chapters explain in full: jobs
(chapter 12) and mail (chapter 15).

Install the modules: `vector2 install db sqlite jobs mail testing`, and pytest with `uv pip install pytest`.

## The settings

{{file app/vector.toml}}

`[jobs]` says how often the app looks for work that is due. `[mail]` names the mail server. Here it is a
small program on this computer. A real server needs its address, TLS and a password in the secrets.

## The tables

{{file app/model.py}}

Both tables have `tenant=True`, so every statement is limited to the company of the caller. Two rules are in
the classes, because the database must hold them: a room name is unique within a company, and a room has one
booking for each day and hour.

## In and out

{{file app/dto.py}}

`day: date` takes `2027-03-14`, and `hour` is limited to the hours of the working day.

## The database functions

{{file app/repo.py}}

`book` first reads the room with `get`. A room of another company is not found, so nobody can book it by
guessing its number. `cancel` locks the booking, checks that it belongs to the caller and removes it, all in
one transaction.

## Routes and the mail

{{file app/app.py}}

`@job` marks a method that runs later. `await self.confirm.later(booking.id)` stores the work in the same
transaction as the booking. When the booking is not saved, no mail is sent, and when it is saved, the mail
cannot be forgotten, not even when the server restarts. A job runs at least once, so `send` gets a `key` that
is the same on every try, and the mail server can tell a repeat from a new mail.

{{seen "check"}}

## The tests

{{file app/test_desk.py}}

`client.run_jobs()` runs the waiting jobs at once, and `client.mails()` shows what would have been sent.
Nothing leaves the computer. Four tests, four things that must never break:

{{seen "tests"}}

## Running it

Start a small program that stands in for the mail server, then `vector2 dev`:

{{file app/sink.py lines=1-8}}

Ann adds a room and books it:

{{seen "room"}}

{{seen "book"}}

Bob asks for the same hour:

{{seen "again"}}

Eve works for another company. She names the room of Acme by its number:

{{seen "eve"}}

{{seen "eve-rooms"}}

For her that room does not exist. Bob cannot cancel Ann's booking:

{{seen "bob-cancel"}}

## Ten people at the same moment

One request after the other is not the hard case. This program starts ten requests for the same hour at once:

{{file app/race.py}}

{{seen "race"}}

One booking and nine refusals. The two mails that reached the stand-in server are the one from the first
booking and the one from the winner of the race:

{{seen "mails"}}

## A mistake: checking before writing

Many people write the rule like this. Count the bookings of that slot, and add one if there is none:

{{file app_nounique/repo.py lines=19-25}}

and drop the unique rule from the model:

{{file app_nounique/model.py lines=13-20}}

Run the same race on SQLite:

{{seen "race-nounique"}}

It looks correct. It is not. SQLite lets only one transaction write at a time, which hides the fault. The
same code with PostgreSQL, where transactions run side by side:

{{seen "pg-race-nounique"}}

More than one person now holds the same room at the same hour. Both requests counted zero before either of
them had written. The number changes from run to run: sometimes all ten get the room, sometimes a few. With the unique
rule back in the model, on PostgreSQL:

{{seen "pg-race"}}

The database refuses the second row, whatever the code did before. A rule that must hold for all requests
belongs in the table, or behind a lock that all of them take. A check in the code is for giving a better
message, not for safety.

The lesson for your tests: a test that sends one request after the other cannot find this kind of fault, and
a database that serializes writes may hide it from a race test too. Test on the database that you use in
production.

## When not to do it this way

A desk with one room and a few users does not need companies, jobs or mail. Also, a unique rule fits slots of
a fixed size. Bookings of free length, such as from 9:15 to 11:40, cannot be expressed as one: there you need
a lock for the room and a check for overlap.

## Summary

- `tenant=True` and a read of the room before the booking keep companies apart.
- A unique rule in the table decides who gets the slot, also under load.
- A job stored with the booking sends the mail; tests run it at once.
- Check-then-write is not safe when transactions run side by side.
