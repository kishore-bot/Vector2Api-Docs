# Vecto as a LangGraph agent

It searches the guides of this site, asks an NVIDIA model, and checks the names in the code before you see the answer.

```mermaid
graph LR
  question --> search
  search -->|found| answer
  search -->|nothing found| end1[says so, without a call]
  answer --> check
  check -->|made-up name, once| answer
  check --> finish
```

## Your key

1. Start the agent once: it makes the file `.env` in this folder.
2. Put your key after `NVIDIA_API_KEY=` and save.

Git ignores `.env`. The key stays in the agent's own process: it is not sent to the browser, not printed and not logged. Never put it into code, a chat or `.env.example`. If it was seen anywhere, delete it at build.nvidia.com and make a new one.

## Start

On Windows: double-click `Start-Agent.cmd` in the folder above. It needs WSL with [uv](https://docs.astral.sh/uv/), and a built site (`bun run build`).

| Command in Linux or WSL | What it does |
| --- | --- |
| `bash agent/run.sh chat` | Talk in the terminal. You see the thinking in grey. It remembers the last three questions |
| `bash agent/run.sh` | The server for the website, only for this computer |
| `bash agent/run.sh test` | Tests, without a key and without a network |

The first start downloads the packages and takes a few minutes.

## Files

| File | Job |
| --- | --- |
| `vecto/settings.py` | reads `.env` |
| `vecto/model.py` | the NVIDIA model |
| `vecto/guides.py` | search by words in `dist/search.js` |
| `vecto/names.py` | finds made-up names |
| `vecto/graph.py` | the graph |
| `vecto/server.py` | the answers for the website |

## Good to know

- Your question, the code that you include and parts of the guides go to NVIDIA. Leave out secrets and private code.
- `THINKING_WEB=true` gives better answers on the website, but the model may need longer than the limit of 110 seconds.
- The search knows the pages of the last build. Old pages give old answers.
