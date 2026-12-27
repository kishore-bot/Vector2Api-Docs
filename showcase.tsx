import { Chart } from "./chart";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Play,
  Terminal,
  Check,
  FileCode,
  Braces,
  Workflow,
} from "lucide-react";
import { Crystal, Blueprint } from "./art";
const paths = [
  ["handlers", "Core concepts", "Map typed Python methods to HTTP routes."],
  ["modules", "Modules", "Add databases, identity and more as you go."],
  ["studio", "Vector Studio", "Explore and call your API inside VS Code."],
];
export function Home({ snippets }: { snippets: string[] }) {
  return (
    <>
      <section className="intro">
        <div className="scene">
          <Crystal />
        </div>
        <div className="copy">
          <div className="release">
            <i /> v2.0 <b /> Developer preview
          </div>
          <h1>
            Vector2API
            <br />
            <span>Documentation</span>
          </h1>
          <p>
            Build APIs in typed Python. A Rust engine handles routing,
            validation and HTTP/3.
          </p>
          <div className="ctas">
            <a href="start.html">
              Get started <ArrowRight />
            </a>
            <a href="reference.html">
              <BookOpen /> API reference
            </a>
          </div>
        </div>
      </section>
      <div className="paths">
        {paths.map(([id, label, desc], i) => (
          <a href={id + ".html"} key={id}>
            <Blueprint kind={i} />
            <div>
              <h2>
                {label} <ArrowUpRight />
              </h2>
              <p>{desc}</p>
            </div>
          </a>
        ))}
      </div>
      <Chart home />
      <section className="lab">
        <div>
          <div className="kicker">
            <Workflow /> Request lifecycle
          </div>
          <h2>From Python to JSON</h2>
          <p>
            Follow one request through the quickstart app. Select a step to see
            what changes.
          </p>
          <div className="steps">
            {[
              "Declare a handler",
              "Call the route",
              "Inspect the response",
            ].map((title, i) => (
              <button type="button" key={title} data-step={i} aria-pressed={!i}>
                <b>0{i + 1}</b>
                {title}
                <ChevronRight />
              </button>
            ))}
          </div>
        </div>
        <div className="files">
          {snippets.map((snippet, i) => (
            <div key={i} hidden={i !== 0} data-file={i}>
              <div className="filename">
                {[<FileCode />, <Terminal />, <Braces />][i]}
                {["app.py", "Terminal", "Response"][i]}
                {i === 2 && (
                  <em>
                    <Check />
                    200 OK
                  </em>
                )}
              </div>
              <div dangerouslySetInnerHTML={{ __html: snippet }} />
            </div>
          ))}
        </div>
      </section>
      <section className="bench">
        <div className="kicker">
          <Terminal /> Vector Studio
        </div>
        <h2>Try a request</h2>
        <p>
          Explore the Orders example in a local simulation. No running server
          required.
        </p>
        <Demo />
      </section>
      <div className="endlinks">
        <a href="studio.html">
          Open the Studio guide <ArrowRight />
        </a>
        <a href="docs_mcp.html">
          Connect MCP <ArrowRight />
        </a>
        <a href="ask_ai.html">
          Set up Vecto <ArrowRight />
        </a>
      </div>
    </>
  );
}
export function Demo() {
  return (
    <div className="sim">
      <div className="simtitle">
        <Terminal /> Vector Studio <small>Simulation</small>
      </div>
      <form id="demo">
        <label>
          Route
          <select id="route">
            <option value="get">GET /orders/&#123;id&#125;</option>
            <option value="list">GET /orders/recent</option>
          </select>
        </label>
        <label id="param">
          Order ID
          <input id="order" type="number" required defaultValue="1" />
        </label>
        <button>
          <Play /> Send
        </button>
      </form>
      <div className="answer" aria-live="polite">
        <strong>Response</strong>
        <pre>Send a request for order 1, then try 2.</pre>
      </div>
    </div>
  );
}
export const entries = [
  [
    "@unit",
    "Routing",
    "Group related handlers under a shared URL prefix.",
    "handlers",
  ],
  ["@query", "Routing", "Declare a GET handler for reads.", "handlers"],
  [
    "@command",
    "Routing",
    "Declare a write with POST, PUT, PATCH or DELETE.",
    "handlers",
  ],
  [
    "@stream",
    "Routing",
    "Yield response items from an async generator.",
    "handlers",
  ],
  [
    "@session",
    "Routing",
    "Exchange messages over a WebSocket.",
    "sessions_live",
  ],
  ["@guard", "Access", "Decide whether a handler can run.", "guard"],
  [
    "@around",
    "Access",
    "Wrap a handler with before and after logic.",
    "around",
  ],
  [
    "Caller",
    "Access",
    "Access the identity attached to the request.",
    "handlers",
  ],
  ["@provider", "Lifecycle", "Register a dependency by type.", "injection"],
  [
    "@on_start",
    "Lifecycle",
    "Run setup when the application starts.",
    "injection",
  ],
  ["@on_stop", "Lifecycle", "Run cleanup at shutdown.", "injection"],
  ["Model", "Data", "Describe a database table with typed fields.", "database"],
  [
    "@db",
    "Data",
    "Declare a database operation that becomes a plan at startup.",
    "database",
  ],
  ["@state", "Data", "Maintain a live view of events.", "state"],
  ["@event", "Data", "Declare an event in your application.", "flow"],
  [
    "@webhook",
    "Integrations",
    "Handle signed incoming webhook calls.",
    "webhooks",
  ],
  [
    "@on_message",
    "Integrations",
    "Handle a message from an MQTT device.",
    "mqtt",
  ],
];
export function Reference() {
  return (
    <section className="symbols">
      <label>
        Filter symbols
        <input type="search" placeholder="Try @query or database" id="filter" />
      </label>
      <p role="status" id="count">
        {entries.length} symbols
      </p>
      {entries.map(([name, group, desc, link]) => (
        <a key={name} href={link + ".html"}>
          <code>{name}</code>
          <span>{desc}</span>
          <small>{group}</small>
          <ChevronRight />
        </a>
      ))}
    </section>
  );
}
