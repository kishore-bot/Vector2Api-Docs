import type { ReactNode } from "react";
import type { Page } from "../model/catalog";
import type { Guide } from "../viewmodel/guide";

const link = (page: Page) => page.id + ".html";

/** `children`: what another feature adds below the article. */
export function GuideView({
  page,
  guide,
  prev,
  next,
  children,
}: {
  page: Page;
  guide: Guide;
  prev: Page;
  next?: Page;
  children?: ReactNode;
}) {
  return (
    <>
      <div className="reading" />
      <div className="paper">
        <div className="crumb">
          <b>{page.group}</b>
          {page.title}
        </div>
        <article dangerouslySetInnerHTML={{ __html: guide.article }} />
        {children}
        <footer>
          <a className="prev" href={link(prev)}>
            <small>Previous</small>
            {prev.title}
          </a>
          {next && (
            <a className="next" href={link(next)}>
              <small>Next</small>
              {next.title}
            </a>
          )}
        </footer>
      </div>
      {guide.toc.length > 0 && (
        <aside className="toc">
          <p>On this page</p>
          <nav aria-label="On this page">
            <i className="gone" aria-hidden="true" />
            <i className="dot" aria-hidden="true" />
            {guide.toc.map(({ slug, name }) => (
              <a key={slug} href={"#" + slug}>
                {name}
              </a>
            ))}
          </nav>
        </aside>
      )}
    </>
  );
}
