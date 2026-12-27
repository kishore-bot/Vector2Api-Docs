# Ask Vecto

Vecto is the AI coding assistant for Vector2API. Choose **Ask Vecto** in the header or **Edit** above an example. The workspace lets you edit, copy and download code without an API key. Download your changes before leaving the page.

## Choose a provider

On Windows, double-click `Start-AI.cmd` in the documentation folder. Choose Gemini or a service that supports the OpenAI Chat Completions request and response format. For a compatible service, enter the full endpoint, model ID and optional API key. Open the URL printed in the terminal and keep the window open. Restart the launcher to switch providers.

For a local Bun server, set these variables in the server environment before starting it.

| Setting | Purpose |
|---|---|
| `AI_PROVIDER` | `gemini` (default) or `compatible` |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Google credentials and optional model override |
| `AI_ENDPOINT` | Full Chat Completions URL, including the path |
| `AI_MODEL` | Model ID served at that endpoint |
| `AI_API_KEY` | Optional bearer token for the compatible endpoint |

For example, if an existing local service exposes Chat Completions on port 1234, use `http://127.0.0.1:1234/v1/chat/completions`. Remote endpoints require HTTPS. Use a trusted endpoint. A service with a different API format needs another adapter.

## Use the LangGraph agent

The folder `agent` holds Vecto as a LangGraph agent with an NVIDIA model. It searches the guides by itself, checks the names in its code and asks the model once more when a name is not in the guides. Double-click `Start-Agent.cmd`: it opens `agent/.env` for your key at the first start. Git ignores that file.

## Ask a question

Try “How do I declare a typed GET route?” The server selects guide excerpts for each question. Select **Include editor code** only if you want to send that text as well. Check the provider shown before sending. Never paste keys in the editor or question.

Review the answer, then choose **Use code in editor**. Undo restores the previous example. The docs never run your code.

Prefer your own coding assistant? Connect the [Docs MCP server](docs_mcp.md). To send a real request to a running backend, use [Vector Studio](studio.md).
