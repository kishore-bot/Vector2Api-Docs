Everything that arrives over the network was written by somebody else. A name can be empty, an age can be
minus five, a date can be in any format, and the body can contain a field that you did not ask for. Code that
checks all of this by hand is long, and the one check that is forgotten is the one that matters.

In Vector2API the types of your classes are the checks. The engine reads them at the start and applies them
to each request before your method runs. This chapter shows what you can say with types, and what the client
gets when a value breaks a rule.

## An app with rules

A sign-up for a meeting:

{{file app/app.py}}

The rules stand next to the fields they belong to.

- `Annotated[str, MinLen(1), MaxLen(40)]` is a string of 1 to 40 characters.
- `Range(min=16, max=120)` limits a number. Both ends are included.
- `Email` is a string that is an e-mail address. `Url` and `Pattern` exist too.
- `date` is a date in the form `2027-03-14`.
- `Meal` is an `Enum`: only its two values pass. `Literal["s", "m", "l"]` does the same without a class.
- `list[Guest]` with `MaxLen(3)` is a list of at most three objects, each checked by its own rules.

A field with a default may be left out. A string without `MaxLen` may have at most 4096 characters, and a list
at most 1000 items, so that a forgotten limit does not leave the door open.

{{seen "check"}}

## A body that passes

{{seen "good"}}

`day` arrived as text and your method got a `date`. `meal` arrived as `"veg"` and your method got
`Meal.VEG`.

## A body that does not

One request with six things wrong:

{{seen "many"}}

All problems come in one answer, each with its place, the name of the rule, the limit when there is one and a
message for a person. A form on a web page can show every mistake at once. The place of a field in a list is
written out: `guests[0].age`.

An empty object:

{{seen "missing"}}

A value of the wrong shape, and a body that is not JSON at all:

{{seen "string"}}

{{seen "not-json"}}

The last one is a 400 and not a 422. A 400 says that the engine could not read the request; a 422 says that
it read it and that a value is wrong. A client can repair a 422 by changing values.

A value in the query follows the same rules:

{{seen "size"}}

## A rule that needs two fields

`last` must not be before `first`. A rule on one field cannot say that. Write it in `__post_init__`, and raise
a `ValueError`:

{{file app/app.py lines=37-44}}

{{seen "period"}}

The check runs when every field has already passed its own rules. Write the message so that it does not
repeat what was sent: it goes to the client. A class with such a check is read by Python, so a route that
uses it always runs in Python.

## Files and forms

A body that a web page sends is not JSON. Mark the class with `Form()`:

{{file app/app.py lines=47-50}}

{{file app/app.py lines=69-72}}

`Upload` is a file. `MaxSize` limits its size, and `Types` lists the kinds that you accept.

`cat.png` in the command is any small PNG file.

{{seen "photo"}}

Now send a text file that claims to be a PNG. The `type=` in the command tells curl what to claim:

{{seen "photo-text"}}

The engine looked at the file and not only at what the client said about it.

## The mistake with optional fields

This is the most common surprise. You write a field that may be `None`:

{{file app_optional/app.py lines=6-9}}

You expect that a client may leave it out. It may not:

{{seen "optional"}}

`str | None` says which values are allowed, `None` among them. It does not say that the field may be missing.
That is what a default says. Send `null` and it passes:

{{seen "optional-null"}}

If a client may leave it out, write `nick: str | None = None`.

## Mistakes found at the start

A rule that does not fit the type is a mistake in your code, not in a request. Here a length rule is on a
number:

{{file app_rule/app.py lines=7-9}}

{{seen "rule"}}

And a body without a class:

{{file app_dict/app.py lines=4-9}}

{{seen "dict"}}

A `dict` has no names and no types, so there is nothing to check and nothing to describe in the API document.
Write a dataclass.

## When not to use a field rule

A rule of a field can only look at that field. Whether a name is already taken, whether the caller may book
that day, or whether a number fits the stock needs the database. Do not try to put such questions into
`__post_init__`. They belong in the database function that writes, where they are safe against a second
request at the same moment (chapters 7 and 8).

## What it costs

The checks cost some time on each request, in the engine. You cannot loosen them for one client that sends
something slightly wrong, such as a number as a string: write the type that you accept, or read the raw body.

## Summary

- The types of a body, a path and a query are the checks, and they run before your code.
- `MinLen`, `MaxLen`, `Range`, `Pattern`, `Email`, `Url`, enums and literals say what is accepted.
- All problems come back together as a 422 with `fields`; a body that cannot be read is a 400.
- `__post_init__` checks fields against each other.
- `Form()` and `Upload` take files, with limits on size and kind.
- A field may be left out only when it has a default.
