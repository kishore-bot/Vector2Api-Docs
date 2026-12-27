## What you build

A todo list where every route needs a bearer token. Ann can read and write; Bob can only read. Without a token the answer is 401. With a token but no permission the answer is 403. Fixed tokens work in dev only; the last step replaces them with a real login.

## How it works

- `app.py` gives `App` two tokens: `ann-token` for Ann with `tasks:read` and `tasks:write`, and `bob-token` for Bob with `tasks:read` only. `Caller` holds the tenant, the user and the permissions.
- `unit.py` replaces `public=True` with `allow="tasks:read"` on `listed` and `one`, and `allow="tasks:write"` on `add` and `comment`.
- The engine checks the token and the permission before any Python runs.
- A request with no token gets 401 `E_UNAUTHORIZED`; a request from Bob to write gets 403 `E_FORBIDDEN`.

## If it does not work

- You see 401 `E_UNAUTHORIZED`: send `Authorization: Bearer ann-token` or `bob-token`.
- You see 403 `E_FORBIDDEN`: the token is known, but that caller lacks the permission for that route.
- You see `error: Remove the fixed tokens. They are for dev only.` outside `dev`: fixed tokens are only for development.
