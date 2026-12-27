## What you build

This step adds no code to the app. It shows the three commands you run before a release: check, doctor and audit. The page shows the real output of check and doctor. Audit needs the network, so it is described in words instead.

## How it works

- check imports the app, prints the routes, and checks the wiring, the borders, the settings of every flavor, who may call each route, and the module commands. It keeps going after a problem that needs no guess, and stops with exit code 1 when there is an error.
- doctor looks at Python, the engine, uvloop, the modules, vector.toml, the port, the certificate dates, each database, free disk and the open file limit. It prints one line each: ok, warning or fault. Exit code 1 means a fault.
- audit asks api.osv.dev about known faults in the public packages. It sends only the names and versions of packages from the public index, over TLS, and only when you run it. Exit code 0 means no known fault, 1 means a known fault, and 2 means it could not check everything.

## If it does not work

- You see warning: or error: from check, or fault from doctor. Fix what is named and run the command again.
- `audit` ends with 2 and lists packages as not checked: it could not reach the network, or a package has no exact version. A lock file such as `uv.lock` has them all.
