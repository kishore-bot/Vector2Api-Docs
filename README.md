<p align="center"><a href="https://vector2api-docs.vercel.app"><img src="docs/screenshots/hero.svg" alt="Vector2API 2.0. Typed Python. Rust engine." width="100%"></a></p>

# Vector2API 2.0 documentation

Open `dist/index.html` directly for the built snapshot. Fonts and search are local. Search uses Ctrl+K or Command+K.

| Dark | Light |
| --- | --- |
| ![The start page, dark](docs/screenshots/desktop.png) | ![The start page, light](docs/screenshots/light.png) |

## Build with Bun

```sh
bun install --frozen-lockfile
bun run check
bun run build
bun start
```

Visit http://localhost:3000. To rebuild from the developer guides of the engine (the folder `../../Vector2Api 2.0/docs`), run `bun run sync` before building. From a different folder layout, use `bun scripts/sync.ts /path/to/docs`. Sync replaces matching Markdown in content and leaves retired files for manual review. Only import trusted developer docs. The renderer allows raw HTML.

The home page replaces the Markdown index. Add guides to `src/features/guides/model/catalog.ts` for custom grouping or leave them under More guides. From start.md it takes the install block, the first Python block and the first `http` block (the request in the glass pane); the build stops when one is gone.

## Put it online

Vercel builds the branch `main` after each push, with the settings of `vercel.json`, and serves `dist/` as static files.

`ASK_AI=off` hides Ask Vecto (button, guide and functions): set it before a build on your computer, or as an environment variable at Vercel, then deploy again.

It runs there as two functions, `api/ask.js` and `api/status.js`. The build makes them from `src/app/api/`; commit them when they change. They stay off until the project at Vercel has a key (Settings, Environment Variables):

| Name | Meaning |
| --- | --- |
| `GEMINI_API_KEY` | Enough for Gemini. `GEMINI_MODEL` chooses another model |
| `NVIDIA_API_KEY` | Enough for Nemotron; it wins when both are set. `NVIDIA_MODEL` chooses another model |
| `AI_PROVIDER=compatible`, `AI_ENDPOINT`, `AI_MODEL`, `AI_API_KEY` | Any other service with the OpenAI form |
| `SITE_HOST` | Only when Vercel does not know the name of the site itself |

Never put a key into a file or into Git. Limits: only pages of this site may ask, 5 questions a minute for each reader, 2 at once in each instance, 4,096 tokens for an answer, and no call for a question that the guides do not cover. The memory of an instance is not shared, so also set a limit for `/api/ask` in the firewall of Vercel and a spending limit at the provider. The free NVIDIA key is for trials: read its terms before you use it for a public site.

## Podman

```sh
podman build -t localhost/vector2-docs:dev .
podman run --rm -p 127.0.0.1:4173:3000 localhost/vector2-docs:dev
```

Visit http://127.0.0.1:4173 in the environment running Podman. If Windows cannot reach WSL localhost, use the static build directly.

## Structure

The site is modular. Each feature has a folder of its own, with the parts of MVVM inside.

```text
content/                 the guides (Markdown)
src/
  core/                  what every feature may use: state, page helpers, sections, search, theme
  features/
    guides/              articles, code blocks, contents, reading progress
    home/                the start page
    search/              Ctrl+K
    preferences/         theme, glass, motion, text size
    reference/           the list of symbols
    performance/         the chart and its measurements
    studio/              the Orders simulation
    editor/              the code editor
    assistant/           Vecto in the browser, and its server side in server/
    docs_mcp/            the MCP server of these docs
  app/                   connects the features: build, server, page frame, browser entries
    shell/motion.css     everything that moves, all of it off with "Reduce motion"
    shell/light.ts       the light on the glass, and the parts that come up once
agent/                   Vecto as a LangGraph agent (Python), see agent/README.md
agent/builder/           a second LangGraph agent that writes parts of this site, checked in a sandbox
tutorial/                the 14 steps: the app of each step, its text, what must happen and what did
book/                    the book: plan.toml, and for each chapter its text, its apps, try.toml and what ran
scripts/sync.ts          brings the guides over from the backend
tests/                   view models, assistant, and the rules below
docs/screenshots/
```

| Part of a feature | What it does | What it may know |
| --- | --- | --- |
| `model/` | Data and where it comes from | only `core` |
| `viewmodel/` | State and decisions | its model, never the page |
| `view/` | `*View.tsx` draws HTML, `bind.ts` connects the page with the view model | its view model and model |

Features never import each other. When one needs another, `src/app` connects them. `tests/structure.test.ts` fails when a rule is broken.

A new feature: make `src/features/NAME/` with the parts that it needs, put its view into `src/app/build.tsx` or `page.tsx`, and call its `bind` in `src/app/browser/client.ts`.

Run all tests with `bun test` after a build.

## The book

`book/plan.toml` lists the chapters; `ready = true` once one is written. `chNN/text.md` brings in real files and
answers with a line of its own: `{{file app/app.py}}`, `{{file app/app.py lines=3-12}}`, `{{seen "name"}}`. Paths are
relative to the folder of the chapter. The build stops when a file, a line or a call is missing, and when a file
changed after its run. Run a chapter on Linux, in a copy of its folder, with the tested `vector2` on the path:
`TRY_PORT=18610 python try_step.py ch01`, then bring `seen.json` and `ran.json` back. The page always says 8443.

## Gemini and code editor

Use Edit on any snippet, or Ask Vecto in the header. CodeMirror loads on demand. You can edit, undo, copy and download without a key, including from a local HTML file. Edits last only on the current page. Download to keep your work. No code is run.

On Windows, double-click `Start-Docs.cmd` for the docs and editor at http://127.0.0.1:4175/ without a key. Keep the terminal open. For Gemini, run `.\Start-Gemini.cmd` in PowerShell in this folder, enter a Google AI Studio key at the hidden prompt, then open the printed URL (port 4176 if the docs are already running on 4175). Stop with Ctrl+C. The launcher prefers the local .tools Bun binary and otherwise needs Bun on PATH. No key is saved by the launcher.

For Bun, set GEMINI_API_KEY in the server process environment and run bun start. For Podman, export the key inside the shell running Podman and pass it by name with `podman run --rm -e GEMINI_API_KEY -p 127.0.0.1:4174:3000 localhost/vector2-docs:dev`. Never put keys in the site content, build arguments or browser. GEMINI_MODEL overrides gemini-3.5-flash-lite.

The last three answers go along with a question. The server finds up to five parts of the guides and sends them with the question, and the editor contents if you say so, to the provider. The answer is streamed: one JSON event on each line, see `src/features/assistant/model/events.ts`. Calls can cost money. The endpoint takes only same-origin calls on localhost and has no login, so use it on your own computer.

## Ask Vecto and MCP

Use Start-AI.cmd to choose Gemini or an OpenAI-compatible Chat Completions API. The endpoint, model ID and optional bearer key are configured in the server process. See content/ask_ai.md for settings. Only send data to trusted providers.

Open this folder in VS Code for .vscode/mcp.json, or use the instructions in content/docs_mcp.md. The generated MCP server needs Bun and the sibling dist directory. It serves the docs locally over stdio, independently of the web preview. See content/studio.md for the separate Vector Studio extension workflow.

## Performance explorer

The chart shows the 98 medians of Test 5, run 20261227T092626Z. `src/features/performance/model/measurements.ts` is made from its `summary.md`, not typed. The page says where 2.0 loses and what was corrected after the run.

The Studio demonstration uses local sample data. No application calls are made. Use Reading preferences to disable motion or transparency.
