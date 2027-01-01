import { copyFile, mkdir } from "node:fs/promises";
import type { ReactNode } from "react";
import { renderToStaticMarkup as html } from "react-dom/server";
import { mark } from "../core/brand";
import { book } from "../features/book/model/book";
import { captions } from "../features/book/model/listings";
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
    const chapter = chapters.find((one) => one.id === page.id);
    if (chapter?.listings) drawn.article = captions(drawn.article, chapter.number!, chapter.listings);
    const contents = chapter && <Contents page={page.id} chapters={chapters} sections={drawn.toc} />;
    const view = (
      <PageView page={page} pages={pages} chart={chart} version={version} contents={contents}>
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

function symbolSection({ title }: Page, url: string): Section {
  const body = symbols.flat().join(" ");
  return { title, section: "Symbols", body, url };
}

await build();
