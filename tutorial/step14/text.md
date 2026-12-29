## What you build

A real login takes the place of the fixed tokens. People sign up and log in themselves, and the app starts in the flavor `release`, with its own keys, its own certificate and its own database.

You need a certificate for this step: put yours into `certs/server.pem` and `certs/server.key`. To try it on your own computer, `openssl` can make one:

```bash
mkdir -p certs
openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:P-256 -nodes -keyout certs/server.key -out certs/server.pem -days 30 -subj /CN=localhost
```

`vector2 secrets set login.key` asks for the signing key of the login. This makes one:

```bash
openssl genpkey -algorithm EC -pkeyopt ec_paramgen_curve:P-256 -outform DER | base64 -w0
```

## How it works

- `app.py` has no `tokens=` any more. The module `login` (`vector2 install login`) says who calls, so no route and no `allow=` changes.
- `[login] sign_up = true` lets anybody make an account in the tenant `home`, with the two permissions. The answer holds an `access_token`, which is sent as before, and a `refresh_token` for a new one.
- `[flavors.release.…]` changes single settings for `release` only: the certificate and the database.
- `vector2 secrets init` makes the key that seals the secrets of `release`. Keep a copy of `.vector/keys/release.key` in a safe place, and never commit it. `secrets.toml` holds only sealed values.
- `vector2 migrate --flavor release` makes the tables. `vector2 run` serves in `release`; it does not start when the database is behind.
- `vector2 new container` writes a `Containerfile`. Then run `podman build -t todo .`: the engine comes from PyPI, and each module from its release. In a container the database belongs into `/data`: see [the container guide](container.md).

## If it does not work

- `Remove the fixed tokens. They are for dev only.`: `app.py` still has `tokens=`.
- `the key for release is missing`: run `vector2 secrets init --flavor release` first.
- `set cert and key in [server]`: only `dev` makes a certificate by itself.
- Everybody is logged out after a restart in `dev`: without `login.key` each run signs with a key of its own. More about accounts, permissions and passkeys: [login](login.md).
