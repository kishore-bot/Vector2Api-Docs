## What you build

This step locks the API. Every route now asks for a caller and a permission. Reads need `tasks:read`; writes need `tasks:write`. The app gets two fixed tokens for dev: `ann-token` for ann, who may read and write, and `bob-token` for bob, who may only read. Fixed tokens work in `dev` only. The last step puts a real login in their place.

## How it works

- `app.py` passes `tokens=` to `App`, with `Caller("home", "ann", ("tasks:read", "tasks:write"))` and `Caller("home", "bob", ("tasks:read",))`.
- `unit.py` replaces `public=True` with `allow="tasks:read"` on `all` and `get`.
- `unit.py` replaces `public=True` with `allow="tasks:write"` on `add` and `comment`.
- The engine checks the token and the permission before any Python runs.
- No valid token gives 401 `E_UNAUTHORIZED`.
- A known caller without the right permission gets 403 `E_FORBIDDEN`.

## If it does not work

- A call without a token answers 401 `E_UNAUTHORIZED`. Send `Authorization: Bearer <token>`.
- Bob posting a task answers 403 `E_FORBIDDEN`. Bob has `tasks:read` only.
- `vector2 check` stops with `error: Remove the fixed tokens. They are for dev only.` outside `dev`. Use fixed tokens only in dev.
