Almost every service has more than one user, and most have more than one company or group of users. Three
questions come with that. Who is calling? What may this person do? Which rows may this person see? A mistake
in any of them is not a bug that a user complains about. It is data that somebody else reads.

Vector2API has a place for each question, and the engine asks it before your code runs.

## The caller

A `Caller` is a verified fact about the request: a **tenant** (the company, family or team that the user
belongs to), a user id and a list of permissions or roles. The client never sends it as data. It comes from
a token that the engine checked. A handler that needs it declares `caller: Caller`.

For development, fixed tokens stand in `App(tokens=...)`. They work in `dev` only.

## The example

Private notes. A member writes notes and reads her own. A lead reads all notes of her company.

Install the modules that this chapter uses, in the folder of the app:
`vector2 install db sqlite roles login`.

The settings switch on the module `roles`:

{{file app/vector.toml}}

The permissions, the roles and the rule:

{{file app/access.py}}

The table:

{{file app/model.py}}

{{file app/repo.py}}

{{file app/app.py}}

## Three layers

**Tenant.** `tenant=True` on the model and a field `tenant_id: str`. The engine adds the tenant of the caller
to every statement, also to the writes. Your code never names it.

**Permission.** `allow=NoteCan.WRITE` on a route. A caller whose roles do not give that permission gets 403.
Who has no token gets 401. Both are decided in Rust before any Python runs.

**Rows.** `@rule(NoteCan.MINE)` with an `only` method says which rows that permission sees. It is not run for
a request. It is read once and becomes part of every statement, so it cannot be forgotten in one route.

`Access` is not asked for by any route either, so it is named in `provide=`. A route that every caller with a
token may use says `allow=SIGNED_IN`.

A role is a set of permissions under a name. A token carries the role, and `Access` says what the role may do.

{{seen "check"}}

The warning is useful: `everything` reads notes without the rule of `notes:mine`. That is what we want here,
a lead sees every note of the company. If you did not want it, the line tells you where to look.

## What each caller sees

Ann and Bob write a note each:

{{seen "add-ann"}}

{{seen "add-bob"}}

Ann lists her notes:

{{seen "ann-mine"}}

She asks for the note of Bob by its number:

{{seen "ann-one-bob"}}

A row outside her rule is "not found", not "forbidden". A 403 would tell her that the note exists.

She asks for all notes:

{{seen "ann-all"}}

Lea, a lead in the same company, may:

{{seen "lea-all"}}

Eve is also a lead, but of another company:

{{seen "eve-all"}}

And with no token:

{{seen "nobody"}}

## Mistakes

**Trusting the client about who it is.** The body has an `owner`:

{{file app_trust/app.py lines=8-34}}

Bob writes a note in the name of Ann:

{{seen "forged"}}

{{seen "forged-list"}}

Nothing is wrong for the engine: the client sent a value of the right type. The repair is that the owner is
never part of the body. Take it from `caller.user_id`, as the good app does.

**A rule that is not registered.** `Access` lists the roles, but not the rule:

{{file app_unlisted/access.py lines=21-27}}

{{seen "unlisted"}}

**A route without `allow`.** With the module `roles` every route says who may call it:

{{file app_open/app.py lines=29-31}}

{{seen "open"}}

**A model without its tenant column.**

{{file app_tenant/model.py}}

{{seen "tenant"}}

## Real accounts

Fixed tokens are for development. The module `login` keeps accounts in your database, with passwords that
are stored as hashes, and gives tokens to those who log in.

{{file app_login/vector.toml}}

{{file app_login/app.py}}

Sign up:

{{seen "sign-up"}}

The answer holds an access token, which works for 15 minutes, and a refresh token for the next one. The
route asks only for a permission, and who the caller is comes from the token. Put the access token in a
variable `TOKEN` and call:

{{seen "me"}}

A wrong password, and then a right one:

{{seen "wrong-password"}}

{{seen "login"}}

The message does not say whether the user name or the password was wrong. In `dev` the server signs with a
key that it makes for this run; a server needs its own key, which chapter 20 is about. Login also has API
keys, two-step login and passkeys, described in [login.md](login.md). An API key holds the permissions that its
owner has now, from the account or from a role; take the role away and the key loses them too.

When the people already have accounts at Google, Entra or Keycloak, use `oidc` in place of `login`. On a
website it needs no Python: `vector.toml` names the provider, and the module brings `/auth/oidc/login`, a
callback and a logout, with the session in a sealed cookie. Anybody with an account at the provider can sign
in, so say which companies may (`tenants`). See [oidc.md](oidc.md#sign-people-in-on-your-website-google-entra-keycloak);
it was not run here.

## The first admin

Roles can also be stored for each tenant and changed while the app runs. Giving a role needs somebody who is
already an admin. For the very first one there is `first_admin`, which asks for no permission and works only
while the tenant has no admin. Call it only from code that you trust, such as the sign-up of a new company,
and take the tenant and user from the verified `Caller`, never from the request: whoever chooses these values
is the admin. It is described in [roles.md](roles.md#the-first-admin-of-a-tenant) and was not run here.

## When not to use a rule

A rule with `only` is for "which rows". A question about one action, such as "may this order still be
cancelled", belongs into the write as a `check` (chapter 8), because it must hold at the moment of the write.
And do not write permissions so fine that nobody knows who has which. A few roles that match the jobs of your
users are easier to check.

## What it costs

The rules are fixed at the start. A rule that an administrator edits in a web page while the app runs is not
this. You also cannot write any Python into `only`: it is a plan like a `@db` function.

## Let another program in

A partner's app wants to show Ann her orders. It must not ask Ann for her password. The partner would then hold
the password for ever, and Ann could not take that back without changing it everywhere. Instead the partner
sends Ann to a page of this app. Ann signs in there and says what the partner may do. The partner gets a token:
it lasts 15 minutes, it has only the permissions of its client, and it can be taken back. That is OAuth 2.0.
The module `oauth` gives the tokens; `login` keeps the accounts.

Install it in the folder of the app: `vector2 install db sqlite login oauth`.

The settings:

{{file app_oauth/vector.toml}}

Two kinds of client are in it. `partner` is a program with a person. Its `redirect` lists the only addresses
that an answer may go to, and it gets tokens only after Ann has signed in. `nightly` is a program without a
person. It has a `secret` and a `tenant`, and it asks for a token with the secret alone. `permissions` is the
most that a client may ask for. `cookie` and `origins` let the sign-in page work in a browser.

The app itself does not know about OAuth. Its routes say which permission they need, as in the rest of this
chapter. The login page is a route of its own, and `login_page` names it. The real page has a form that posts
to `/auth/login`; see [oauth.md](oauth.md). Here it only has to exist:

{{file app_oauth/app.py}}

The secret of the program without a person is stored with `vector2 secrets`, never in the file. The secret
below is a dummy for this book; a real one comes from `openssl rand -base64 32`.

{{seen "keys"}}

The check knows the login page and the routes:

{{seen "check-oauth"}}

A partner that sends its people to a plain `http` address is refused. Nothing starts:

{{seen "partner-http"}}

The server of `app_oauth` is then started and asked. Another program first reads the addresses of this server:

{{seen "metadata"}}

Ann's browser part cannot be run here, so only the first step is shown. The partner sends Ann to `/oauth/authorize`
with a code challenge (PKCE). Ann is not signed in, so the server sends her to the login page first:

{{seen "person"}}

An address that is not on the list gets no answer to that address at all. The page says the link does not work:

{{seen "wrong-redirect"}}

The program without a person asks for its own token, with its secret:

{{seen "nightly-token"}}

With that token it reads the orders of its tenant. Its caller is `client:nightly`, not a person:

{{seen "mine"}}

The same token may not write. It has `orders:read` only:

{{seen "cancel"}}

A wrong secret gets no token, and a client with a browser does not get one without a person:

{{seen "wrong-secret"}}

{{seen "partner-no-secret"}}

And the orders need a token, as before:

{{seen "no-token"}}

What a token may do:

- It never gives more than the client's `permissions`. For a person it never gives more than the person may do
  at that moment, and a role counts inside those limits.
- It is not the person. It cannot change a password, make API keys, or allow another program.
- Take a permission away from a client, and the program loses it at its next refresh.
- The refresh token works once. `POST /oauth/revoke` ends the access of a program.

Only the answers above were run. The refresh and the revoke were not run here; the rules are in
[oauth.md](oauth.md#what-a-token-may-do). Other clients were tried against this module outside this book: the
official MCP Python client 2.4.1 and Authlib 1.10 both signed in. That was not run here either.

## Summary

- The caller comes from a verified token, never from the body.
- `tenant=True` keeps companies apart, on every statement.
- `allow=` says which permission a route needs; roles are sets of permissions.
- `only` rules say which rows a permission sees; a row outside is a 404.
- `login` gives real accounts; fixed tokens are for `dev`.
- Another program gets a token of its own, with the permissions of its client. It never gets a password; `oauth` gives it.
