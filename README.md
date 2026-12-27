# Vector2API 2.0 documentation

Open `dist/index.html` directly for the built snapshot. Fonts and search are local. Search uses Ctrl+K or Command+K.

## Build with Bun

```sh
bun install --frozen-lockfile
bun run check
bun run build
bun start
```

Visit http://localhost:3000. To rebuild from the developer guides in the sibling backend, run `bun run sync` before building. From a different folder layout, use `bun sync.ts /path/to/docs`. Sync replaces matching Markdown in content and leaves retired files for manual review. Only import trusted developer docs. The renderer allows raw HTML.

The home page replaces the Markdown index. Add guides to `src/features/guides/model/catalog.ts` for custom grouping or leave them under More guides. The first Python block in start.md supplies the overview example.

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
  core/                  what every feature may use: state, page helpers, sections, theme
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
agent/                   Vecto as a LangGraph agent (Python), see agent/README.md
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

## Gemini and code editor

Use Edit on any snippet, or Ask Vecto in the header. CodeMirror loads on demand. You can edit, undo, copy and download without a key, including from a local HTML file. Edits last only on the current page. Download to keep your work. No code is run.

On Windows, double-click `Start-Docs.cmd` for the docs and editor at http://127.0.0.1:4175/ without a key. Keep the terminal open. For Gemini, run `.\Start-Gemini.cmd` in PowerShell in this folder, enter a Google AI Studio key at the hidden prompt, then open the printed URL (port 4176 if the docs are already running on 4175). Stop with Ctrl+C. The launcher prefers the local .tools Bun binary and otherwise needs Bun on PATH. No key is saved by the launcher.

For Bun, set GEMINI_API_KEY in the server process environment and run bun start. For Podman, export the key inside the shell running Podman and pass it by name with `podman run --rm -e GEMINI_API_KEY -p 127.0.0.1:4174:3000 localhost/vector2-docs:dev`. Never put keys in the site content, build arguments or browser. GEMINI_MODEL overrides gemini-3.5-flash-lite.

Each question is independent. The server selects up to five documentation excerpts and sends them with the question and optionally the editor contents to Google. The related links show context supplied, not verified citations. Review suggestions before use. Calls can consume paid quota. Only use this endpoint locally with trusted users. It accepts same-origin HTTP on localhost or loopback and has no public-user authentication. Run `bun test` after building for mocked API checks.



## Ask Vecto and MCP

Use Start-AI.cmd to choose Gemini or an OpenAI-compatible Chat Completions API. The endpoint, model ID and optional bearer key are configured in the server process. See content/ask_ai.md for settings. Only send data to trusted providers.

Open this folder in VS Code for .vscode/mcp.json, or use the instructions in content/docs_mcp.md. The generated MCP server needs Bun and the sibling dist directory. It serves the docs locally over stdio, independently of the web preview. See content/studio.md for the separate Vector Studio extension workflow.

## Performance explorer

The site contains a historical snapshot of 77 medians from Test 4, run 20261226T010811Z. The source table pairs the CPU and client counts with workload, server, requests per second, p99 milliseconds and server memory MB. `src/features/performance/model/measurements.ts` preserves those values with release names. The 2.0 goal is calculated from the 1.0.0 row and has no measured series. Update the source note and add a separate measured series only after a comparable run.

The Studio demonstration uses local sample data. No application calls are made. Use Reading preferences to disable motion or transparency.
