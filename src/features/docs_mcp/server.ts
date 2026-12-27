import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { parse } from "../../core/sections";
import { readDocs, searchDocs } from "./model";

// This file is built to mcp/server.js, beside dist/.
const pages = parse(
  await Bun.file(new URL("../dist/search.js", import.meta.url)).text(),
);
const server = new McpServer({ name: "vector2-docs", version: "2.0.0" });
const annotations = { readOnlyHint: true, openWorldHint: false };
server.registerTool(
  "search_docs",
  {
    description:
      "Find Vector2API 2.0 guide sections. Use the returned id with read_docs.",
    annotations,
    inputSchema: { query: z.string().trim().min(1).max(300) },
  },
  async ({ query }) => {
    const hits = searchDocs(pages, query);
    return { content: [{ type: "text", text: JSON.stringify(hits) }] };
  },
);
server.registerTool(
  "read_docs",
  {
    description: "Read a Vector2API guide section by exact id.",
    annotations,
    inputSchema: { id: z.string().max(250) },
  },
  async ({ id }) => {
    const text = readDocs(pages, id);
    return {
      isError: !text,
      content: [
        {
          type: "text",
          text: text ?? "Unknown section. Use search_docs first.",
        },
      ],
    };
  },
);
await server.connect(new StdioServerTransport());
