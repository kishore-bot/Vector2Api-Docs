import type { ReactNode } from "react";
import { early } from "../features/preferences/model/preferences";
import type { Page } from "../features/guides/model/catalog";
import { PreferencesView } from "../features/preferences/view/PreferencesView";
import { SearchView } from "../features/search/view/SearchView";
import { Backdrop } from "./shell/Backdrop";
import { Header } from "./shell/Header";
import { Nav } from "./shell/Nav";
import { Workbench } from "./shell/Workbench";

/** The frame around every page. */
export function PageView({
  page,
  pages,
  chart,
  children,
}: {
  page: Page;
  pages: Page[];
  chart: boolean;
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
        {/* Only Chromium bends what lies behind a pane; the others blur it. */}
        <script
          dangerouslySetInnerHTML={{
            __html: "if(navigator.userAgentData)document.documentElement.classList.add('lens')",
          }}
        />
        <link rel="stylesheet" href="style.css" />
        <link rel="stylesheet" href="workspace.css" />
        <link rel="stylesheet" href="motion.css" />
        <link rel="stylesheet" href="assistant.css" />
        {home && <link rel="stylesheet" href="home.css" />}
        {chart && (
          <>
            <link rel="stylesheet" href="plot.css" />
            <script defer src="graphs.js" />
          </>
        )}
        <script defer src="client.js" />
      </head>
      <body className={home ? "landing" : "document"}>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Backdrop />
        <Header id={page.id} />
        <div className="shell">
          <Nav page={page} pages={pages} />
          <div className="shade" />
          <main id="main" className={home ? "home" : "reader"}>
            {children}
          </main>
        </div>
        <SearchView />
        <PreferencesView />
        <Workbench />
      </body>
    </html>
  );
}
