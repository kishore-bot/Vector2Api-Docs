The codes that the engine writes, from [errors.md](errors.md). Your own classes add codes that start with `E_` (chapter 8). A program should act on the `code`, never on the text of the message.

## The engine

| Status | `code` | Who answers it, and when |
| --- | --- | --- |
| 400 | `E_BAD_REQUEST` | The request cannot be read: not JSON, not UTF-8, a broken head or query string, a bad `Idempotency-Key`. |
| 401 | `E_UNAUTHORIZED` | No caller, or a token that does not count. `Unauthorized`. A login too old for `fresh=` says `insufficient_user_authentication` ([login.md](login.md)). |
| 403 | `E_FORBIDDEN` | The caller may not do this. `Forbidden`. |
| 404 | `E_NOT_FOUND` | No route, or `NotFound`. |
| 405 | `E_METHOD` | The path does not support the method. |
| 408 | `E_TIMEOUT` | The request took too long to arrive. |
| 409 | `E_CONFLICT` | `Conflict`: the request clashes with the current state. |
| 413 | `E_TOO_LARGE` | The body is larger than `max_body_bytes`. `TooLarge`. |
| 415 | `E_MEDIA_TYPE` | The body is not sent as `application/json`, or a [form](forms.md) not as one. |
| 422 | `E_VALIDATION` | The request was read and a value breaks a type or a rule. `Invalid`. |
| 422 | `E_IDEMPOTENCY_KEY` | The `Idempotency-Key` belongs to another request. `KeyReused`. |
| 429 | `E_RATE_LIMIT` | Too many requests. `RateLimited`. |
| 500 | `E_INTERNAL` | A fault of the app. The reason is in the log, never in the answer; `X-Request-Id` names the line. |
| 502 | `E_UNCERTAIN` | Nobody knows whether it was done. `Uncertain`. |
| 503 | `E_OVERLOAD`, `E_UNAVAILABLE`, `E_POOL_TIMEOUT`, `E_DATABASE_DOWN`, `E_ROLES_UNKNOWN` | Try again later: `Retry-After: 1`, unless your `Unavailable` says another time in `headers=`. |
| 504 | `E_DEADLINE` | The answer took too long. `DeadlineExceeded`. |

## Some codes of modules

A module may add codes of its own, and its guide lists them. Two examples:

| Code | When | Guide |
| --- | --- | --- |
| `E_PAYMENT_INVALID` | a payment was refused | [payments](payments.md) |
| `E_SESSION_CLOSED` | a live session has ended | [sessions_live](sessions_live.md) |
