import { Chart } from "./chart";
import { Workbench } from "./workbench";
import { Sparkles, CodeXml } from "lucide-react";
import { renderToStaticMarkup as html } from "react-dom/server";
import {
  Search,
  Sun,
  Moon,
  Menu,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  Copy,
  Terminal,
  Boxes,
  X,
  Check,
  SlidersHorizontal,
} from "lucide-react";
import { mkdir, readdir, copyFile } from "node:fs/promises";
import { Marked, Renderer } from "marked";
import hl from "highlight.js";
import { catalog, groups } from "./catalog";
import { Home, Reference, Demo, entries } from "./showcase";
import { mark } from "./art";
const docs = catalog(await readdir("content"));
type Page = (typeof docs)[number];
const out = "dist/";
await mkdir(out, { recursive: true });
const write = (path: string, data: string) => Bun.write(out + path, data);
for (const font of ["inter", "jetbrains-mono"])
  await copyFile(
    "node_modules/@fontsource-variable/" +
      font +
      "/files/" +
      font +
      "-latin-wght-normal.woff2",
    out + font + ".woff2",
  );
for (const [pkg, name] of [
  ["@fontsource-variable/inter", "inter"],
  ["@fontsource-variable/jetbrains-mono", "mono"],
  ["lucide-react", "icons"],
])
  await copyFile(
    "node_modules/" + pkg + "/LICENSE",
    out + name + "-license.txt",
  );
await copyFile("workspace.css", out + "workspace.css");
await copyFile("plot.css", out + "plot.css");
await copyFile("design.css", out + "design.css");
await copyFile("style.css", out + "style.css");
await write(
  "logo.svg",
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#8999ff" d="' +
    mark +
    '"/></svg>',
);
const built = await Bun.build({
  entrypoints: ["./client.ts", "./editor.ts", "./graphs.ts"],
  outdir: "dist",
  minify: true,
  format: "iife",
});
if (!built.success) throw Error(String(built.logs));
const search: { url: string; title: string; section: string; body: string }[] =
  [];
const link = (id: string) => id + ".html";
const start = (await Bun.file("content/start.md").text()).replace(
  /\r\n/g,
  "\n",
);
function code(text: string, lang = "text") {
  const language = hl.getLanguage(lang) ? lang : "text";
  return html(
    <div className="code">
      <div className="bar">
        <span className="language">{lang}</span>
        <button data-edit="" aria-label="Edit example">
          <CodeXml /> Edit
        </button>
        <button data-copy="" aria-label="Copy code">
          <Copy />
          <Check /> <span>Copy</span>
        </button>
      </div>
      <pre tabIndex={0}>
        <code
          dangerouslySetInnerHTML={{
            __html: hl.highlight(text, { language }).value,
          }}
        />
      </pre>
    </div>,
  );
}
function Nav({ page }: { page: Page }) {
  return (
    <aside id="nav">
      <button className="mobile close" aria-label="Close navigation">
        <X />
      </button>
      {Object.keys(groups).map((group) => (
        <div key={group}>
          <h4>{group}</h4>
          {docs
            .filter((d) => d.group === group)
            .map(({ id, title, Icon }) => (
              <a
                key={id}
                href={link(id)}
                aria-current={page.id === id ? "page" : undefined}
              >
                <Icon />
                {title}
              </a>
            ))}
        </div>
      ))}
    </aside>
  );
}
function Header({ id }: { id: string }) {
  return (
    <header>
      <div className="head">
        <button
          className="mobile menu"
          aria-label="Open navigation"
          aria-controls="nav"
          aria-expanded="false"
        >
          <Menu />
        </button>
        <a className="brand" href="index.html">
          <svg viewBox="0 0 24 24">
            <defs>
              <linearGradient id="identity" x2="1" y2=".3">
                <stop stopColor="#6ae4ff" />
                <stop offset=".5" stopColor="#8295ff" />
                <stop offset="1" stopColor="#bd95ff" />
              </linearGradient>
            </defs>
            <path d={mark} fill="url(#identity)" />
          </svg>
          Vector2API <small>v2.0</small>
        </a>
        <div className="primary">
          {[
            ["index", "Docs"],
            ["reference", "API reference"],
            ["studio", "Vector Studio"],
            ["performance", "Performance"],
          ].map(([url, label]) => (
            <a
              key={url}
              className={
                url === id ||
                (url === "index" &&
                  !["reference", "studio", "performance"].includes(id))
                  ? "selected"
                  : ""
              }
              href={link(url)}
            >
              {label}
            </a>
          ))}
        </div>
        <button className="search" aria-label="Search docs">
          <Search />
          <span>Search docs…</span>
          <kbd>⌘ K</kbd>
        </button>
        <button
          className="ask"
          aria-label="Ask Vecto and open code editor"
          title="Ask Vecto"
        >
          <Sparkles />
          <span>Ask Vecto</span>
        </button>
        <button
          className="theme"
          aria-label="Toggle light or dark theme"
          title="Switch theme"
        >
          <Sun />
          <Moon />
        </button>
        <button
          className="settings"
          aria-label="Reading preferences"
          title="Reading preferences"
        >
          <SlidersHorizontal />
        </button>
      </div>
    </header>
  );
}
function Dialogs() {
  return (
    <>
      <dialog id="find">
        <label>
          <Search />
          <input
            type="search"
            aria-label="Search documentation"
            placeholder="Search guides, code and commands…"
          />
          <button aria-label="Close search">
            <X />
          </button>
        </label>
        <div id="results" />
      </dialog>
      <dialog id="prefs">
        <div className="bar">
          Reading preferences
          <button aria-label="Close preferences">
            <X />
          </button>
        </div>
        <label>
          Glass effects
          <input type="checkbox" id="glass" />
        </label>
        <label>
          Reduce motion
          <input type="checkbox" id="still" />
        </label>
        <label>
          Larger article text
          <input id="large" type="checkbox" />
        </label>
      </dialog>
    </>
  );
}
for (const [i, page] of docs.entries()) {
  const { id, title, group } = page;
  const toc: { slug: string; name: string }[] = [];
  const renderer = new Renderer();
  renderer.code = ({ text, lang }) => code(text, lang);
  renderer.heading = function ({ depth, tokens, text }) {
    const name = text.replace(/[`*]/g, "");
    const slug =
      name
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, "")
        .trim()
        .replace(/ +/g, "-") || "section";
    const anchor =
      slug + (toc.some((t) => t.slug === slug) ? "-" + toc.length : "");
    if (depth === 2) toc.push({ slug: anchor, name });
    return (
      "<h" +
      depth +
      ' id="' +
      anchor +
      '">' +
      this.parser.parseInline(tokens) +
      "</h" +
      depth +
      ">"
    );
  };
  const md = i
    ? (await Bun.file("content/" + id + ".md").text())
        .replace(/\r\n/g, "\n")
        .replace(/\]\(([\w-]+)\.md/g, "]($1.html")
    : "";
  let article = new Marked({ renderer }).parse(md, {
    async: false,
  }) as string;
  if (id === "performance")
    article = article.replace("<h2", html(<Chart />) + "<h2");
  const parts = md.split(/^## /m);
  parts.forEach((body, k) =>
    search.push({
      title,
      section: k ? toc[k - 1]?.name || "" : "",
      body: body.slice(0, 24000),
      url: link(id) + (k && toc[k - 1] ? "#" + toc[k - 1].slug : ""),
    }),
  );
  if (id === "reference")
    search.push({
      title,
      section: "Symbols",
      body: entries.flat().join(" "),
      url: link(id),
    });
  const prev = docs[i - 1],
    next = docs[i + 1];
  const view = (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <title>{title + " · Vector2API 2.0"}</title>
        <link rel="icon" href="logo.svg" />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.className=['light','solid','large','still'].filter(x=>localStorage[x]==='1').join(' ')}catch{}",
          }}
        />
        <link rel="stylesheet" href="style.css" />
        <link rel="stylesheet" href="workspace.css" />
        <link rel="stylesheet" href="design.css" />
        {(!i || id === "performance") && (
          <>
            <link rel="stylesheet" href="plot.css" />
            <script defer src="graphs.js" />
          </>
        )}
        <script defer src="client.js" />
      </head>
      <body className={!i ? "landing" : "document"}>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header id={id} />
        <div className="shell">
          <Nav page={page} />
          <div className="shade" />
          <main id="main" className={i ? "reader" : "home"}>
            {!i ? (
              <Home
                snippets={[
                  code(
                    start.split("```python")[1].split("```")[0].trim(),
                    "python",
                  ),
                  code(
                    "curl -k https://127.0.0.1:8443/greetings/hello",
                    "bash",
                  ),
                  code(JSON.stringify({ message: "hello" }, null, 2), "json"),
                ]}
              />
            ) : (
              <>
                <div className="reading" />
                <div className="paper">
                  <div className="crumb">
                    <a href="index.html">Docs</a>
                    <ChevronRight />
                    {group}
                    <ChevronRight />
                    {title}
                  </div>
                  <article dangerouslySetInnerHTML={{ __html: article }} />
                  {id === "reference" && <Reference />}
                  {id === "studio" && (
                    <>
                      <h2>Try the Orders example</h2>
                      <Demo />
                    </>
                  )}
                  <footer>
                    <a href={link(prev.id)}>
                      <ArrowLeft />
                      {prev.title}
                    </a>
                    {next && (
                      <a href={link(next.id)}>
                        {next.title}
                        <ArrowRight />
                      </a>
                    )}
                  </footer>
                </div>
                {toc.length > 0 && (
                  <nav>
                    <h4>On this page</h4>
                    {toc.map(({ slug, name }) => (
                      <a key={slug} href={"#" + slug}>
                        {name}
                      </a>
                    ))}
                  </nav>
                )}
              </>
            )}
          </main>
        </div>
        <Dialogs />
        <Workbench />
      </body>
    </html>
  );
  await write(link(id), "<!doctype html>" + html(view));
}
await write("search.js", "window.docsIndex=" + JSON.stringify(search));
console.log(docs.length, "pages,", search.length, "search entries");

const mcp = await Bun.build({
  entrypoints: ["./mcp.ts"],
  outdir: "mcp",
  naming: "server.js",
  target: "bun",
  minify: true,
});
if (!mcp.success) throw Error(String(mcp.logs));
