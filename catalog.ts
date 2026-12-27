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
  FileCode,
  Radio,
  ShieldCheck,
  KeyRound,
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
export function catalog(files: string[]) {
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
export const cards: [string, string, string, LucideIcon, string][] = [
  [
    "handlers",
    "Routing & handlers",
    "Define endpoints, handle requests and return typed responses.",
    Route,
    "violet",
  ],
  [
    "database",
    "Database",
    "Model your data, run migrations and write typed queries.",
    Database,
    "cyan",
  ],
  [
    "injection",
    "Dependency injection",
    "Connect providers and manage their lifetime across requests.",
    Layers,
    "amber",
  ],
  [
    "roles",
    "Access control",
    "Set permissions and restrict which rows each user can see.",
    KeyRound,
    "pink",
  ],
  [
    "events",
    "Events & flows",
    "Publish events and follow changes across workers.",
    Activity,
    "green",
  ],
  [
    "openapi",
    "OpenAPI",
    "Describe your endpoints and explore your generated API.",
    FileCode,
    "blue",
  ],
];
