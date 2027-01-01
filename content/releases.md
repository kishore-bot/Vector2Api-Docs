# Releases & support

You should know today when the next version comes, how long yours gets corrections, and
that an update does not break your app without a warning. This is the plan.

> The plan starts with the stable version 2.0.0. Until then 2.0 is a test version: it
> changes when it must, and only the newest one gets corrections.

## The rhythm

| | When | What it brings | Example |
| --- | --- | --- | --- |
| **Security, urgent** | As soon as the correction is ready and tested, on any day | The one correction | 2.1.3 |
| **Monthly update** | The second Tuesday of each month | Security and other corrections, newer libraries inside. No new features. A month without corrections has no update | 2.1.4 |
| **Feature release** | Twice a year, in April and October, on the same Tuesday | New features, the newest Python | 2.2.0 |
| **Test version** | Four weeks before each feature release | The same features, to try with your app | 2.2.0b1 |

A monthly update is always safe to take: it changes no name, no setting and no answer,
unless a security hole cannot be closed in another way. Then its notes say so first.

Why October: Python brings its new version each October, and ours follows in the same month.

## How long a version gets corrections

Two versions at a time, so each one is looked after for a year:

| Version | Security | Other corrections |
| --- | --- | --- |
| The newest feature release | yes | yes |
| The one before it | yes, until the next one comes | no |
| Older | no | no |

So you have six months to move from one feature release to the next. There is no version
with longer support: two that are well looked after are worth more than five that are not.

## Nothing goes without a warning

1. What will go is marked as old in a feature release. It keeps working, and a warning says
   what to write in its place.
2. It works for at least two more feature releases: a year.
3. It is taken out only in a new main version, such as 3.0. The notes show the old and the
   new code side by side.

What is marked as a *trial* in these guides may change in any feature release.

## Latest first

New apps should start on what is new, not on what is old and familiar.

- **Python:** the three newest versions, now 3.15, 3.14 and 3.13. A new Python is supported in
  our October release. The oldest of the four goes in the same release.
- **Rust and the libraries inside:** looked through every month, and brought up to date when the
  tests pass.
- **Protocols and standards:** the newest stable version first. A draft is a trial, and its
  guide says so.
- **Newest does not mean untested.** Something new comes in only when all tests pass with it.
  When the old one is faster or safer, we stay with it and write down why.

## Developer first

When two ways are possible, the one that is better for the person who writes the app wins,
also when it is more work for us.

- **You say what, the engine does how.** A class, a type or a decorator. No wiring by hand.
- **A message says what to do.** An error names the place and the change, not only the fault.
- **The smallest app stays small.** What not every app needs is a [module](modules.md), and you
  pay nothing for one that you do not use.
- **A guide is part of the feature.** A feature without a guide is not finished.
- **We say what does not work.** Limits stand in the guides, and what was not tested is called so.

## Before you update

```sh
vector2 check        # what the new version would refuse, before it serves
vector2 migrate      # when the notes say that a table changed
```

Found a security hole? Please do not open a public issue: [contact us](contact.md) says how
to tell us in private.
