import { askAi } from "../../../core/features";
type Item = [string, string];
/** The groups of the menu, in order: file name, title, icon. */
export const groups: Record<string, Item[]> = {
  "Getting started": [
    ["index", "Overview"],
    ["start", "Quickstart"],
    ["handlers", "Handlers"],
    ["types", "Types & validation"],
    ["answers", "Answers & DTOs"],
    ["errors", "Errors"],
    ["database", "Database"],
    ["queries", "Queries"],
    ["injection", "Dependency injection"],
    ["settings", "Configuration"],
    ["tools", "Project commands"],
    ["reference", "API reference"],
  ],
  Web: [
    ["forms", "Forms & file uploads"],
    ["files_out", "HTML, files, redirects"],
    ["raw", "Raw routes"],
    ["sessions_live", "WebSockets"],
    ["rates", "Rate limits"],
    ["cors", "CORS"],
    ["compression", "Compression"],
    ["openapi", "OpenAPI"],
    ["versions", "API versions"],
    ["languages", "Languages"],
    ["around", "Middleware"],
  ],
  Files: [
    ["static", "Static files"],
    ["uploads", "Large uploads"],
    ["files", "File sharing"],
  ],
  Data: [
    ["storage", "Stored files"],
    ["cache", "Cache & limits for all"],
    ["replicas", "Replicas"],
    ["row-security", "Row security"],
    ["audit", "Audit log"],
    ["geo", "Maps"],
    ["state", "Live state"],
    ["userdata", "Personal data"],
    ["share", "Shared queries"],
    ["together", "Parallel reads"],
  ],
  "Access & security": [
    ["login", "Login & accounts"],
    ["oidc", "Google, Keycloak, Entra"],
    ["oauth", "Let other apps in"],
    ["roles", "Roles & permissions"],
    ["guard", "Guards"],
    ["sessions", "Browser sessions"],
    ["cookie_sessions", "Sessions in a cookie"],
  ],
  Structure: [
    ["architecture", "How it is built"],
    ["borders", "Feature borders"],
    ["circles", "Circles"],
    ["services", "Services"],
    ["build", "Build for a server"],
    ["container", "Container"],
    ["modules", "Modules"],
    ["native-extensions", "Native extensions"],
  ],
  Background: [
    ["jobs", "Jobs & schedules"],
    ["flow", "Send & Flow"],
    ["events", "Stored events"],
    ["batches", "Batches"],
    ["sagas", "Sagas"],
    ["brokers", "Brokers"],
    ["mqtt", "MQTT"],
    ["locks", "Locks"],
    ["threads", "Threads & CPU"],
    ["flags", "Flags"],
  ],
  Integrations: [
    ["asyncapi-authzen", "AsyncAPI"],
    ["csv", "CSV"],
    ["http", "HTTP calls"],
    ["webhooks", "Webhooks"],
    ["mail", "Send mail"],
    ["mail-in", "Incoming mail"],
    ["notify", "Notifications"],
    ["payments", "Payments"],
    ["graphql", "GraphQL"],
    ["grpc", "gRPC"],
  ],
  AI: [
    ["ai", "AI & agents"],
    ["rag", "RAG: your documents"],
    ["mcp", "Your routes as MCP tools"],
    ["mcp_client", "App MCP client"],
    ["agent-memory", "Agent memory"],
    ["langchain", "LangChain"],
    ["a2a", "Agent to agent"],
    ["evals", "Evals"],
    ["sandbox", "Sandbox"],
    ["experimental-protocols", "Experimental protocols"],
  ],
  Tools: [
    ["dev", "vector2 dev"],
    ["check", "CLI checks"],
    ["testing", "Testing"],
    ["fuzz", "Fuzz tests"],
    ["format", "Format"],
    ["doctor", "Doctor & audit"],
    ["logs", "Logs"],
    ["otel", "OpenTelemetry"],
    ["profiler", "Profiler"],
    ["dashboard", "Dashboard"],
    ["decision", "Decisions"],
  ],
  "Editor & help": [
    ["performance", "Performance"],
    ["studio", "Vector Studio"],
    ["vscode", "VS Code"],
    ["debugger", "Debugger"],
    ["coding-agents", "Coding agents"],
    ["pypi", "PyPI page"],
    ["windows", "Windows"],
    ["advisor", "AI advisor"],
    ["report", "Report a failure"],
    ["ask_ai", "Ask Vecto"],
    ["docs_mcp", "Docs MCP server"],
  ],
  "The Team CodeX": [
    ["about", "About us"],
    ["releases", "Releases & support"],
    ["contact", "Contact us"],
  ],
};
export type Page = { id: string; title: string; group: string };

/** All pages in the order of the menu. A guide without a group goes to "More guides". */
export function catalog(
  files: string[],
  tutorial: { id: string; title: string }[] = [],
  book: { id: string; title: string }[] = [],
): Page[] {
  const named = new Set(Object.values(groups).flat().map(([id]) => id));
  const others = files
    .filter((file) => file.endsWith(".md") && file !== "README.md")
    .map((file) => file.slice(0, -3))
    .filter((id) => !named.has(id))
    .sort();
  for (const id of others)
    if (!/^[\w-]+$/.test(id)) throw Error("Invalid slug " + id);
  const items = (made: { id: string; title: string }[]) => made.map(({ id, title }): Item => [id, title]);
  const menu: [string, Item[]][] = Object.entries(groups);
  // Right after the first group: a new reader looks there.
  menu.splice(1, 0, ["Tutorial", items(tutorial)], ["The book", items(book)]);
  menu.push([
    "More guides",
    others.map((id): Item => [id, id.replace(/[_-]/g, " ")]),
  ]);
  return menu.flatMap(([group, items]) =>
    items
      .filter(([id]) => id !== "ask_ai" || askAi())
      .map(([id, title]) => ({ id, title, group })),
  );
}
