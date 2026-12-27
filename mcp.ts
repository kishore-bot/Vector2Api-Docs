import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
const raw = await Bun.file(
  new URL("../dist/search.js", import.meta.url),
).text();
const pages: { url: string; title: string; section: string; body: string }[] =
  JSON.parse(raw.slice("window.docsIndex=".length));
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
    const terms = query.toLowerCase().split(/\s+/);
    const hits = pages
      .map((p) => {
        const title = (p.title + " " + p.section).toLowerCase(),
          body = p.body.toLowerCase();
        return {
          id: p.url,
          title: p.title,
          section: p.section,
          excerpt: p.body.slice(0, 220),
          score: terms.reduce(
            (n, t) => n + (title.includes(t) ? 5 : body.includes(t) ? 1 : 0),
            0,
          ),
        };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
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
    const page = pages.find((p) => p.url === id);
    return {
      isError: !page,
      content: [
        {
          type: "text",
          text: page
            ? page.title + "\n" + page.body
            : "Unknown section. Use search_docs first.",
        },
      ],
    };
  },
);
await server.connect(new StdioServerTransport());
