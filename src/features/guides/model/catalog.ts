import {
  House,
  Rocket,
  Boxes,
  Settings2,
  Terminal,
  Route,
  Braces,
  Layers,
  Shield,
  Database,
  SquareStack,
  Waypoints,
  Radio,
  ShieldCheck,
  Cookie,
  Workflow,
  Zap,
  Activity,
  Network,
  MessagesSquare,
  Split,
  HardDrive,
  Upload,
  Folder,
  Webhook,
  FileJson,
  Plug,
  BrainCircuit,
  CreditCard,
  BookOpen,
  type LucideIcon,
} from "lucide-react";
type Item = [string, string, LucideIcon];
/** The groups of the menu, in order: file name, title, icon. */
export const groups: Record<string, Item[]> = {
  "Getting started": [
    ["index", "Overview", House],
    ["start", "Quickstart", Rocket],
    ["reference", "API reference", BookOpen],
    ["performance", "Performance", Activity],
    ["modules", "Modules", Boxes],
    ["studio", "Vector Studio", Terminal],
    ["ask_ai", "Ask Vecto", BrainCircuit],
    ["docs_mcp", "Docs MCP server", Plug],
    ["settings", "Configuration", Settings2],
    ["check", "CLI checks", Terminal],
  ],
  Fundamentals: [
    ["handlers", "Handlers", Route],
    ["types", "Types & validation", Braces],
    ["injection", "Dependency injection", Layers],
    ["database", "Database", Database],
    ["around", "Middleware", SquareStack],
    ["borders", "Feature boundaries", Waypoints],
    ["services", "Services", Network],
  ],
  "Access & security": [
    ["guard", "Guards", Shield],
    ["roles", "Roles & permissions", ShieldCheck],
    ["sessions", "Browser sessions", Cookie],
  ],
  "Live & async": [
    ["sessions_live", "WebSockets", Radio],
    ["flow", "Send & Flow", Workflow],
    ["events", "Stored events", Zap],
    ["state", "Live state", Activity],
    ["share", "Shared queries", Split],
    ["together", "Parallel reads", Layers],
    ["batches", "Batches", Boxes],
    ["sagas", "Sagas", Workflow],
    ["brokers", "Brokers", MessagesSquare],
    ["mqtt", "MQTT", Radio],
  ],
  "Files & integrations": [
    ["static", "Static files", Folder],
    ["uploads", "Uploads", Upload],
    ["files", "File sharing", HardDrive],
    ["openapi", "OpenAPI", FileJson],
    ["grpc", "gRPC", Plug],
    ["webhooks", "Webhooks", Webhook],
    ["payments", "Payments", CreditCard],
  ],
  "AI & tools": [
    ["mcp_client", "App MCP client", Plug],
    ["langchain", "LangChain", BrainCircuit],
  ],
};
export type Page = { id: string; title: string; Icon: LucideIcon; group: string };

/** All pages in the order of the menu. A guide without a group goes to "More guides". */
export function catalog(files: string[]): Page[] {
  const known = Object.values(groups)
    .flat()
    .map(([id]) => id);
  for (const file of files.sort()) {
    if (!file.endsWith(".md") || file === "README.md") continue;
    const id = file.slice(0, -3);
    if (!/^[\w-]+$/.test(id) || id === "index")
      throw Error("Invalid slug " + id);
    if (!known.includes(id))
      (groups["More guides"] ??= []).push([
        id,
        id.replace(/[_-]/g, " "),
        BookOpen,
      ]);
  }
  return Object.entries(groups).flatMap(([group, items]) =>
    items.map(([id, title, Icon]) => ({ id, title, Icon, group })),
  );
}
