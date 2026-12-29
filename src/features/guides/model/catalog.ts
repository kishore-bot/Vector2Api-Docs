import { askAi } from "../../../core/features";
import {
  House,
  Rocket,
  Route,
  Braces,
  Database,
  Settings2,
  Boxes,
  BookOpen,
  Activity,
  Terminal,
  BrainCircuit,
  Plug,
  Radio,
  Folder,
  Upload,
  HardDrive,
  FileJson,
  Languages,
  SquareStack,
  Split,
  Layers,
  Shield,
  ShieldCheck,
  Cookie,
  Workflow,
  Zap,
  MessagesSquare,
  MapPin,
  Lock,
  Flag,
  Mail,
  Bell,
  ScrollText,
  Copy,
  UserRound,
  FlaskConical,
  Bug,
  Stethoscope,
  Gauge,
  Container,
  PencilRuler,
  Wrench,
  Globe,
  CircleDot,
  Lightbulb,
  Code,
  Cpu,
  GraduationCap,
  type LucideIcon,
} from "lucide-react";
type Item = [string, string, LucideIcon];
/** The groups of the menu, in order: file name, title, icon. */
export const groups: Record<string, Item[]> = {
  "Getting started": [
    ["index", "Overview", House],
    ["start", "Quickstart", Rocket],
    ["handlers", "Handlers", Route],
    ["types", "Types & validation", Braces],
    ["answers", "Answers & DTOs", FileJson],
    ["errors", "Errors", Bug],
    ["database", "Database", Database],
    ["injection", "Dependency injection", Terminal],
    ["settings", "Configuration", Settings2],
    ["modules", "Modules", Boxes],
    ["tools", "Project commands", Wrench],
    ["reference", "API reference", BookOpen],
  ],
  Web: [
    ["forms", "Forms & file uploads", FileJson],
    ["files_out", "HTML, files, redirects", Folder],
    ["raw", "Raw routes", Terminal],
    ["sessions_live", "WebSockets", Radio],
    ["static", "Static files", Folder],
    ["uploads", "Large uploads", Upload],
    ["files", "File sharing", HardDrive],
    ["openapi", "OpenAPI", FileJson],
    ["languages", "Languages", Languages],
    ["around", "Middleware", SquareStack],
    ["share", "Shared queries", Split],
    ["together", "Parallel reads", Layers],
  ],
  Data: [
    ["storage", "Stored files", HardDrive],
    ["cache", "Cache & limits for all", Gauge],
    ["replicas", "Replicas", Database],
    ["row-security", "Row security", Lock],
    ["audit", "Audit log", ScrollText],
    ["geo", "Maps", MapPin],
    ["state", "Live state", Activity],
    ["userdata", "Personal data", UserRound],
  ],
  "Access & security": [
    ["login", "Login & accounts", UserRound],
    ["oidc", "Google, Keycloak, Entra", Globe],
    ["roles", "Roles & permissions", ShieldCheck],
    ["guard", "Guards", Shield],
    ["sessions", "Browser sessions", Cookie],
    ["cookie_sessions", "Sessions in a cookie", Cookie],
  ],
  Structure: [
    ["architecture", "How it is built", Boxes],
    ["borders", "Feature borders", Globe],
    ["circles", "Circles", Copy],
    ["services", "Services", Layers],
  ],
  Background: [
    ["jobs", "Jobs & schedules", Workflow],
    ["flow", "Send & Flow", Workflow],
    ["events", "Stored events", Zap],
    ["batches", "Batches", Boxes],
    ["sagas", "Sagas", Workflow],
    ["brokers", "Brokers", MessagesSquare],
    ["mqtt", "MQTT", Radio],
    ["locks", "Locks", Lock],
    ["flags", "Flags", Flag],
  ],
  Integrations: [
    ["asyncapi-authzen", "AsyncAPI", Languages],
    ["http", "HTTP calls", Globe],
    ["webhooks", "Webhooks", Plug],
    ["mail", "Send mail", Mail],
    ["mail-in", "Incoming mail", Mail],
    ["notify", "Notifications", Bell],
    ["payments", "Payments", Gauge],
    ["graphql", "GraphQL", Code],
    ["grpc", "gRPC", Plug],
  ],
  AI: [
    ["ai", "AI & agents", BrainCircuit],
    ["rag", "RAG: your documents", BookOpen],
    ["mcp", "Your routes as MCP tools", Plug],
    ["mcp_client", "App MCP client", Plug],
    ["agent-memory", "Agent memory", BrainCircuit],
    ["langchain", "LangChain", BrainCircuit],
    ["a2a", "Agent to agent", CircleDot],
    ["evals", "Evals", Gauge],
    ["sandbox", "Sandbox", FlaskConical],
    ["experimental-protocols", "Experimental protocols", Globe],
  ],
  Tools: [
    ["dev", "vector2 dev", Cpu],
    ["check", "CLI checks", Terminal],
    ["testing", "Testing", Bug],
    ["fuzz", "Fuzz tests", Stethoscope],
    ["format", "Format", PencilRuler],
    ["doctor", "Doctor & audit", Stethoscope],
    ["logs", "Logs", ScrollText],
    ["profiler", "Profiler", Gauge],
    ["dashboard", "Dashboard", Activity],
    ["decision", "Decisions", Lightbulb],
    ["container", "Container", Container],
    ["native-extensions", "Native extensions", Code],
  ],
  "Editor & help": [
    ["performance", "Performance", Activity],
    ["studio", "Vector Studio", Terminal],
    ["vscode", "VS Code", Code],
    ["windows", "Windows", Terminal],
    ["advisor", "AI advisor", Lightbulb],
    ["report", "Report a failure", Flag],
    ["ask_ai", "Ask Vecto", BrainCircuit],
    ["docs_mcp", "Docs MCP server", Plug],
  ],
};
export type Page = { id: string; title: string; Icon: LucideIcon; group: string };

/** All pages in the order of the menu. A guide without a group goes to "More guides". */
export function catalog(
  files: string[],
  tutorial: { id: string; title: string }[] = [],
): Page[] {
  const named = new Set(Object.values(groups).flat().map(([id]) => id));
  const others = files
    .filter((file) => file.endsWith(".md") && file !== "README.md")
    .map((file) => file.slice(0, -3))
    .filter((id) => !named.has(id))
    .sort();
  for (const id of others)
    if (!/^[\w-]+$/.test(id)) throw Error("Invalid slug " + id);
  const steps = tutorial.map(({ id, title }): Item => [id, title, GraduationCap]);
  const menu: [string, Item[]][] = Object.entries(groups);
  // Right after the first group: a new reader looks there.
  menu.splice(1, 0, ["Tutorial", steps]);
  menu.push([
    "More guides",
    others.map((id): Item => [id, id.replace(/[_-]/g, " "), BookOpen]),
  ]);
  return menu.flatMap(([group, items]) =>
    items
      .filter(([id]) => id !== "ask_ai" || askAi())
      .map(([id, title, Icon]) => ({ id, title, Icon, group })),
  );
}
