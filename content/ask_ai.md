# Ask Vecto

Vecto is the AI coding assistant for Vector2API. Choose **Ask Vecto** in the header or **Edit** above an example. The workspace lets you edit, copy and download code without an API key. Download your changes before leaving the page.

## The quickest way: the LangGraph agent

Double-click `Start-Agent.cmd` in the documentation folder. The first start makes the file `agent/.env`: put your NVIDIA key into it after `NVIDIA_API_KEY=` and start again. Git ignores that file. Then open the address that is shown.

The agent searches the guides by itself, checks the names in its code, and writes the answer again when a name is not in the guides. When the page says that NVIDIA does not offer a model to your key, put another one after `NVIDIA_MODEL=` in the same file.

## Another provider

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

## Ask a question

Try “How do I declare a typed GET route?” You see what Vecto does: it searches the guides, thinks, writes, and with the agent also checks the code. The answer appears while it is written.

- **Stop** ends an answer, and so does Escape. What is there stays.
- **Try again** asks the same question once more after a fault. When a limit is reached, it counts down first.
- A question may go on from the last three answers, such as “and with a filter?”. **New** begins a new talk.
- Select **Include editor code** only if you want to send that text as well. Never paste keys in the editor or the question.

Under each answer stand the parts of the guides that it came from. Review the code, then choose **Use in editor** or **Copy**. Undo restores the previous example. The docs never run your code.

Your question, the last answers, parts of the guides and the code that you include go to the provider that is named below the box.

Prefer your own coding assistant? Connect the [Docs MCP server](docs_mcp.md). To send a real request to a running backend, use [Vector Studio](studio.md).
