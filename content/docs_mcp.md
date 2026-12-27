# Docs MCP server

Connect an MCP-compatible assistant to this documentation over standard input and output. The assistant can search the guides and read individual sections. The server runs locally and requires no model API key. Your assistant may share tool results with its model provider.

## Connect VS Code

Open the documentation folder as your workspace. With the Windows Bun executable included in this local setup, merge this entry into `.vscode/mcp.json`.

```json
{
  "servers": {
    "vector2-docs": {
      "type": "stdio",
      "command": "${workspaceFolder}/.tools/bun.exe",
      "args": ["${workspaceFolder}/mcp/server.js"]
    }
  }
}
```

If Bun is on PATH, you can use `bun` for the command. For another workspace or client, use absolute paths to Bun and the generated `mcp/server.js` file. Keep the sibling `dist` directory with the server. Start the server from your client's MCP settings.

## Try the tools

Ask your assistant to search for “database migrations” and read the matching section.

| Tool | Input | Result |
| --- | --- | --- |
| `search_docs` | `query` | Up to eight matching section IDs and excerpts |
| `read_docs` | `id` copied from a search result | The matching section of the built guide |

The server reads the built documentation index only. It cannot edit files, execute examples or call your application. Rebuild with `bun run build` and restart the MCP server after changing the guides.

## MCP in your backend

The [MCP client module](mcp_client.md) lets a Vector2API app use tools from other servers. The separate trial `mcp` module exposes selected application routes at `POST /mcp` over Streamable HTTP. The docs server above uses stdio and does not expose those routes.
