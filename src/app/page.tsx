import type { ReactNode } from "react";
import { early } from "../features/preferences/model/preferences";
import type { Page } from "../features/guides/model/catalog";
import { PreferencesView } from "../features/preferences/view/PreferencesView";
import { SearchView } from "../features/search/view/SearchView";
import { lineOf } from "../core/lines";
import { BookHeader } from "./shell/BookHeader";
import { Header } from "./shell/Header";
import { Nav } from "./shell/Nav";
import { Workbench } from "./shell/Workbench";

/** The frame around every page. */
export function PageView({
  page,
  pages,
  chart,
  diagrams,
  version,
  contents,
  children,
}: {
  page: Page;
  pages: Page[];
  chart: boolean;
  diagrams: boolean;
  /** The name of a file with the mark of what is in it. */
  version: (name: string) => string;
  /** The contents of the book: a page with them is in the reader of the book, not in the site. */
  contents?: ReactNode;
  children: ReactNode;
}) {
  const home = page.id === "index";
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <title>{page.title + " | Vector2API 2.0"}</title>
        <link rel="icon" href="logo.svg" />
        <script dangerouslySetInnerHTML={{ __html: early }} />
        <link rel="preload" as="font" type="font/woff2" href="overpass.woff2" crossOrigin="" />
        <link rel="stylesheet" href={version("style.css")} />
        <link rel="stylesheet" href={version("workspace.css")} />
        <link rel="stylesheet" href={version("motion.css")} />
        {contents && <link rel="stylesheet" href={version("book.css")} />}
        {page.id === "book" && <link rel="stylesheet" href={version("title.css")} />}
        {page.id === "architecture" && <link rel="stylesheet" href={version("layers.css")} />}
        {page.id === "releases" && <link rel="stylesheet" href={version("releases.css")} />}
        {diagrams && <link rel="stylesheet" href={version("diagram.css")} />}
        {home && <link rel="stylesheet" href={version("home.css")} />}
        {chart && (
          <>
            <link rel="stylesheet" href={version("plot.css")} />
            <script defer src={version("graphs.js")} />
          </>
        )}
        <script defer src={version("client.js")} />
        {/* The page behind a link is made ready while the pointer rests on the link. */}
        <script
          type="speculationrules"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({ prerender: [{ where: { href_matches: "/*.html" }, eagerness: "moderate" }] }),
          }}
        />
      </head>
      <body className={(home ? "landing line-start" : (contents ? (page.id === "book" ? "book cover-page" : "book") : "document") + " line-" + lineOf(page.group))}>
        <a className="skip" href="#main">
          Skip to content
        </a>
        {contents ? <BookHeader /> : <Header id={page.id} />}
        <div className="shell">
          {contents ?? <Nav page={page} pages={pages} />}
          <div className="shade" />
          <main id="main" className={home ? "home" : "reader"}>
            {children}
          </main>
        </div>
        <SearchView of={contents ? "the book" : "guides, code and commands"} />
        <PreferencesView />
        <Workbench />
      </body>
    </html>
  );
}
