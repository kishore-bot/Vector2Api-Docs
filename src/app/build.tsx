import { copyFile, mkdir } from "node:fs/promises";
import type { ReactNode } from "react";
import { renderToStaticMarkup as html } from "react-dom/server";
import { mark } from "../core/brand";
import { book, type BookPage } from "../features/book/model/book";
import { captions } from "../features/book/model/listings";
import { whole } from "../features/book/model/print";
import { Whole } from "../features/book/view/WholeView";
import { Chapter, Contents } from "../features/book/view/BookView";
import { TitleView } from "../features/book/view/TitleView";
import { write as sectionsFile, type Section } from "../core/sections";
import { catalog, type Page } from "../features/guides/model/catalog";
import { files, firstPython, read } from "../features/guides/model/content";
import { code } from "../features/guides/view/code";
import { block } from "../features/guides/view/diagram";
import { GuideView } from "../features/guides/view/GuideView";
import { Layers } from "../features/guides/view/Layers";
import { Releases } from "../features/guides/view/Releases";
import { NotFoundView } from "../features/guides/view/NotFoundView";
import { guide } from "../features/guides/viewmodel/guide";
import { quickstart } from "../features/home/model/home";
import { probes } from "../features/home/model/probes";
import { HomeView } from "../features/home/view/HomeView";
import { ChartView } from "../features/performance/view/ChartView";
import { symbols } from "../features/reference/model/symbols";
import { ReferenceView } from "../features/reference/view/ReferenceView";
import { DemoView } from "../features/studio/view/DemoView";
import { pages as tutorial } from "../features/tutorial/model/steps";
import { PageView } from "./page";

const OUT = "dist/";
const FONTS = "node_modules/@fontsource-variable/";
const copies = {
  "overpass.woff2": FONTS + "overpass/files/overpass-latin-wght-normal.woff2",
  "jetbrains-mono.woff2": FONTS + "jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
  "overpass-license.txt": FONTS + "overpass/LICENSE",
  "mono-license.txt": FONTS + "jetbrains-mono/LICENSE",
  "icons-license.txt": "node_modules/lucide-react/LICENSE",
  "style.css": "src/core/theme/style.css",
  "home.css": "src/features/home/view/home.css",
  "book.css": "src/features/book/view/book.css",
  "title.css": "src/features/book/view/title.css",
  "layers.css": "src/features/guides/view/layers.css",
  "releases.css": "src/features/guides/view/releases.css",
  "diagram.css": "src/features/guides/view/diagram.css",
  "workspace.css": "src/app/shell/workspace.css",
  "motion.css": "src/app/shell/motion.css",
  "plot.css": "src/features/performance/view/plot.css",
  "studio.png": "src/features/studio/view/studio.png",
  "studio-app.png": "src/features/studio/view/studio-app.png",
  "studio-logs.png": "src/features/studio/view/studio-logs.png",
  "studio-inspect.png": "src/features/studio/view/studio-inspect.png",
  "studio-database.png": "src/features/studio/view/studio-database.png",
  "studio-side.png": "src/features/studio/view/studio-side.png",
  "studio-advisor.png": "src/features/studio/view/studio-advisor.png",
};

async function bundle(options: Parameters<typeof Bun.build>[0]) {
  const built = await Bun.build({ minify: true, ...options });
  if (!built.success) throw Error(String(built.logs));
}

async function assets() {
  for (const [name, from] of Object.entries(copies))
    // The comments of a style sheet are for us, not for the reader's line.
    if (name.endsWith(".css")) await Bun.write(OUT + name, (await Bun.file(from).text()).replace(/\/\*[\s\S]*?\*\/\s*/g, ""));
    else await copyFile(from, OUT + name);
  await Bun.write(
    OUT + "logo.svg",
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><style>path{stroke:#000}' +
      "@media(prefers-color-scheme:dark){path{stroke:#fff}}</style>" +
      `<g fill="none" stroke-width="${mark.width}" stroke-linecap="round">` +
      `<path opacity=".5" d="${mark.right}"/><path opacity=".85" d="${mark.left}"/></g></svg>`,
  );
  const browser = ["client", "editor", "graphs", "scene"];
  await bundle({
    entrypoints: browser.map((name) => `./src/app/browser/${name}.ts`),
    outdir: "dist",
    format: "iife",
    // The browser has no environment: the switch is written into the files.
    define: { "process.env.ASK_AI": JSON.stringify(process.env.ASK_AI ?? "") },
  });
}

/** The home page: the install command and the first app of the first guide, the recorded answers, the map. */
async function home(pages: Page[], scene: string) {
  const text = await read("start");
  const start = quickstart(text);
  const snippets = [code(start.install, "bash"), code(firstPython(text), "python")];
  return <HomeView start={start} snippets={snippets} probes={await probes()} pages={pages} scene={scene} />;
}

/** A picture keeps its place before it arrives, and is fetched when the reader comes near it. */
async function sized(article: string) {
  for (const [tag, name] of article.matchAll(/<img src="([\w-]+\.png)"/g)) {
    // The width and the height stand at the start of a PNG file.
    const head = new DataView(await Bun.file(OUT + name).slice(16, 24).arrayBuffer());
    article = article.replace(tag, `${tag} width="${head.getUint32(0)}" height="${head.getUint32(4)}" loading="lazy" decoding="async"`);
  }
  return article;
}

/** What other features add below the article of a guide. */
const extras: Record<string, ReactNode> = {
  reference: <ReferenceView />,
  studio: (
    <>
      <h2>Try the Orders example</h2>
      <DemoView />
    </>
  ),
};

async function build() {
  await mkdir(OUT, { recursive: true });
  await assets();
  const steps = await tutorial();
  const chapters = await book();
  const pages = catalog(await files(), steps, chapters);
  // The pages that are not a file of `content/`: made from the folders of `tutorial/` and `book/`.
  const made = new Map([...steps, ...chapters].map((one) => [one.id, one.text]));
  const sections: Section[] = [];
  // The articles of the chapters, for the page that has the whole book.
  const sheets: { id: string; article: string }[] = [];
  // The name of a file says what is in it, so a browser may keep it for good.
  const marks = new Map<string, string>();
  for (const name of [...Object.keys(copies), "client.js", "graphs.js", "scene.js"].filter((name) => /\.(css|js)$/.test(name)))
    marks.set(name, Bun.hash(await Bun.file(OUT + name).bytes()).toString(36));
  const version = (name: string) => `${name}?v=${marks.get(name)}`;
  for (const [i, page] of pages.entries()) {
    const isHome = page.id === "index";
    const url = page.id + ".html";
    const text = isHome ? "" : (made.get(page.id) ?? (await read(page.id)));
    const drawn = guide({ title: page.title, url }, text, block);
    sections.push(...drawn.sections);
    if (page.id === "reference") sections.push(symbolSection(page, url));
    const chart = page.id === "performance";
    if (chart)
      drawn.article = drawn.article.replace("<h2", html(<ChartView />) + "<h2");
    if (page.id === "architecture") drawn.article = drawn.article.replace("<h2", html(<Layers />) + "<h2");
    if (page.id === "releases") drawn.article = drawn.article.replace("<h2", html(<Releases />) + "<h2");
    drawn.article = await sized(drawn.article);
    const chapter = chapters.find((one) => one.id === page.id);
    if (chapter?.listings) drawn.article = captions(drawn.article, chapter.number!, chapter.listings);
    if (chapter && !chapter.planned) sheets.push({ id: page.id, article: drawn.article });
    const contents = chapter && <Contents page={page.id} chapters={chapters} sections={drawn.toc} />;
    const view = (
      <PageView page={page} pages={pages} chart={chart} diagrams={drawn.article.includes('class="diagram"')} version={version} contents={contents}>
        {isHome ? (
          await home(pages, version("scene.js"))
        ) : chapter?.planned ? (
          <TitleView chapters={chapter.planned} intro={chapter.intro!} />
        ) : chapter ? (
          <Chapter page={page.id} chapters={chapters} article={drawn.article} />
        ) : (
          <GuideView
            page={page}
            guide={drawn}
            prev={pages[i - 1]}
            next={pages[i + 1]}
          >
            {extras[page.id]}
          </GuideView>
        )}
      </PageView>
    );
    await Bun.write(OUT + url, "<!doctype html>" + html(view));
  }
  await wholeBook(whole(sheets), chapters, pages, version);
  await notFound(pages, version);
  await Bun.write(OUT + "search.js", sectionsFile(sections));
  await bundle({
    entrypoints: ["./src/features/docs_mcp/server.ts"],
    outdir: "mcp",
    naming: "server.js",
    target: "bun",
  });
  // The functions of Vercel. They are in Git, because Vercel looks for them before it builds.
  await bundle({
    entrypoints: ["./src/app/api/ask.ts", "./src/app/api/status.ts"],
    outdir: "api",
    target: "node",
  });
  console.log(pages.length, "pages,", sections.length, "search entries");
}

/** The whole book on one page, for paper and PDF. It is no station of the site: search and the arrows leave it out. */
async function wholeBook(sheets: { id: string; article: string }[], chapters: BookPage[], pages: Page[], version: (name: string) => string) {
  const page = { id: "book-print", title: "The book on one page", group: "The book" };
  const view = (
    <PageView page={page} pages={pages} chart={false} diagrams={false} version={version} contents={<Contents page={page.id} chapters={chapters} sections={[]} />}>
      <Whole sheets={sheets} intro={chapters[0].intro!} />
    </PageView>
  );
  await Bun.write(OUT + "book-print.html", "<!doctype html>" + html(view));
}

/** The page for an address that has none. It is asked for from any folder, so its links start at the top. */
async function notFound(pages: Page[], version: (name: string) => string) {
  const page = { id: "404", title: "Page not found", group: "" };
  const view = (
    <PageView page={page} pages={pages} chart={false} diagrams={false} version={version}>
      <NotFoundView />
    </PageView>
  );
  const text = "<!doctype html>" + html(view).replace("<head>", '<head><base href="/">').replace('href="#main"', 'href="404.html#main"');
  await Bun.write(OUT + "404.html", text);
}

function symbolSection({ title }: Page, url: string): Section {
  const body = symbols.flat().join(" ");
  return { title, section: "Symbols", body, url };
}

await build();
