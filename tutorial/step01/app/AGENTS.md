# For coding agents

A Vector2API app: typed Python classes, served by a Rust engine.

## Commands, in this folder
- `vector2 check --json` after every change. No `error` and no `warning` may stay.
- `vector2 explain --json`: features, routes, who may enter, tables and events, with
  file and line.
- `vector2 format`: layout and unused imports. It comes from a module:
  `vector2 install format --from FOLDER`.
- `vector2 dev` serves the app.
- `vector2 new feature NAME [FIELD:TYPE ...]` adds a working feature with its tests
  (`title:str price:Decimal`; `--small` for one route).

`check` and `explain` import the app, so they run its code.

## Borders
- A feature is a folder in `features/`. It imports only `features.OTHER.api` of another
  feature, never its service, unit or tables.
- One file for each job: `unit.py` (paths, who may call), `dto.py` (what comes in and
  goes out), `service.py` (rules), `repo.py` (`@db`), `model.py` (tables, private),
  `errors.py`. A file that grows may become a folder of the same name.
- Direction: unit, then service, then repo, then model. `dto.py` imports none of them,
  `unit.py` never imports `model.py` or answers with a table. `core/` never imports a
  feature.
- A call into another feature goes through a `@contract` in its `api.py`.

## Rules
- Bodies and answers are typed classes (dataclasses or models), never a dict.
- Every way into the app says who may enter: `allow=`, `public=True`, `guards=`,
  `rate=`, a parameter `caller: Caller`, or `sender=`. Without one of them a signed-in
  caller is needed. A method never reads a token or a header.
- Never fetch `vector2api` packages from a public index (`uv sync`, `pip install`
  without `--no-index`): install them from the folder with the wheels.
