Your app works on your computer. A server on the internet is a different place: it has real certificates and
secrets, it must say what it is doing, and it must be replaced without losing requests. This chapter takes a
small app to the flavor `release`, on this computer, with a certificate of an authority that you make yourself.

Install: `vector2 install pulse`.

## The app

{{file app/vector.toml}}

{{file app/app.py}}

`key: Secret` is a value that is never written to a file of your code, and that prints as `<REDACTED>`. The
certificate paths exist only for `release`; `dev` makes its own.

## A certificate

A browser trusts certificates of authorities that it knows. For a test you make your own authority, and let
curl trust it. A real server uses a certificate of a public authority.

`san.txt` holds the line `subjectAltName=DNS:localhost,IP:127.0.0.1`: the names for which the certificate
holds.

{{seen "ca"}}

Keep `ca.key` and `server.key` out of version control.

## Secrets

Without the secret, the release check refuses:

{{seen "nosecret"}}

Make the key of the flavor, once, and store the value. The tool asks for it, or reads it from the input as
here. It is encrypted in `secrets.toml`, and only the key in `.vector/keys` opens it.

{{seen "secret"}}

Keep a copy of that key in a safe place. Without it the secrets are lost; with it, anybody can read them.

## Check before you ship

{{seen "check"}}

`config show` lists every setting of the flavor and where it comes from, without printing secrets:

{{seen "config"}}

Put `check` of every flavor that you deploy into your pipeline, and start the app once there, because some
mistakes only show at the start (chapter 18).

## Run it

{{seen "start"}}

{{seen "curl"}}

There is no `-k` here: curl checked the certificate against your authority.

## Health and metrics

With `health = true`, `/healthz` answers for a load balancer or a container:

{{seen "health"}}

`metrics = true` gives `/metrics` in the form of Prometheus. In `release` it needs a token with the
permission `pulse.read`, so that nobody on the internet reads your numbers:

{{seen "metrics"}}

With `[pulse] enabled = true` each request has a trace id, which appears in the log and in error answers, and
`vector2 dashboard` shows a live view. To send traces to another system use [otel.md](otel.md). The engine's
own guide to logs is [logs.md](logs.md). Also see [compression.md](compression.md) and, for a web page on
another address, [cors.md](cors.md).

## Updates

`vector2 run` stops on SIGTERM after the running requests end, within `[limits] drain` (10 seconds):

{{seen "stop"}}

For an update without a pause, start the new version beside the old one, let your load balancer or proxy
send new requests to it, and then stop the old one. Change the database in two releases (chapter 7), so that
both versions work with it for a while. A certificate is renewed by writing the new files.

## In a container

`vector2 new container` writes a `Containerfile` and a `.dockerignore`. The database belongs in a volume, not
in the image. This book did not build an image: the base images were not on the computer. See
[container.md](container.md).

## Before you go live

`vector2 audit` compares the packages of your app with a public list of known faults. It sends their names
and versions to that list, which is why it runs only when you ask. It was not run here. `vector2 doctor`
tells whether a computer can run the app.

## When not to do it this way

A service inside a company that is already behind a gateway may not need to speak TLS itself, but then the
gateway is part of your security and must be configured as carefully. Do not run `dev` on a server: it
accepts fixed tokens and reloads code.

## What it costs

Certificates expire, secrets must be kept, and a key that is lost cannot be recovered. Each of these needs an
owner.

## Summary

- `release` needs real certificates and secrets; `check` and `config show` tell you what is missing.
- `vector2 run` serves, and stops gracefully.
- `pulse` gives health and metrics, closed by default.
- Run the new version beside the old, and keep database changes compatible.
