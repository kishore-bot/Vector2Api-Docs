import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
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
          <a href="index.html">Docs</a>
          <ChevronRight />
          {page.group}
          <ChevronRight />
          {page.title}
        </div>
        <article dangerouslySetInnerHTML={{ __html: guide.article }} />
        {children}
        <footer>
          <a href={link(prev)}>
            <ArrowLeft />
            {prev.title}
          </a>
          {next && (
            <a href={link(next)}>
              {next.title}
              <ArrowRight />
            </a>
          )}
        </footer>
      </div>
      {guide.toc.length > 0 && (
        <nav>
          <h4>On this page</h4>
          {guide.toc.map(({ slug, name }) => (
            <a key={slug} href={"#" + slug}>
              {name}
            </a>
          ))}
        </nav>
      )}
    </>
  );
}
