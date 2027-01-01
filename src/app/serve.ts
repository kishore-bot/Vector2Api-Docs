import { status } from "../features/assistant/server/provider";
import { ask } from "../features/assistant/server/ask";
import { join } from "node:path";
const server = Bun.serve({
  maxRequestBodySize: 65536,
  idleTimeout: 120,
  port: Number(process.env.PORT || 3000),
  hostname: process.env.HOST || "127.0.0.1",
  fetch(req) {
    const path = new URL(req.url).pathname;
    if (path === "/api/ask") return ask(req);
    if (path === "/api/status")
      return Response.json(status(), {
        headers: { "Cache-Control": "no-store" },
      });
    const file = path === "/" ? "index.html" : path.slice(1);
    const missing = () => new Response(Bun.file("dist/404.html"), { status: 404 });
    if (!/^[\w-]+\.(html|css|js|woff2|svg|png|json|txt)$/.test(file)) return missing();
    const asset = Bun.file(join("dist", file));
    return asset.size
      ? new Response(asset, {
          headers: { "X-Content-Type-Options": "nosniff" },
        })
      : missing();
  },
});
console.log("Docs available at", server.url.href);

process.on("SIGTERM", () => {
  void server.stop(true);
});
