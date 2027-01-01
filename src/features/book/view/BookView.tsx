import { ChevronLeft, ChevronRight, X } from "lucide-react";

export type Chapter = { id: string; title: string; number?: string };

/** "4. Say what" as its number and its name. */
const split = ({ id, title, number }: Chapter) => ({
  id,
  mark: number && number !== "0" ? number : "",
  name: title.replace(/^(\w+)\. /, ""),
});

/** The contents of the book, with the sections of the open chapter. */
export function Contents({
  page,
  chapters,
  sections,
}: {
  page: string;
  chapters: Chapter[];
  sections: { slug: string; name: string }[];
}) {
  return (
    <aside id="nav" className="contents" aria-label="Contents of the book">
      <div className="pages">
        <button className="mobile close" aria-label="Close contents">
          <X />
        </button>
        <ol>
          {chapters.map(split).map(({ id, mark, name }) => (
            <li key={id} className={id === page ? "open" : undefined}>
              <a href={id + ".html"} aria-current={id === page ? "page" : undefined}>
                <b>{mark}</b>
                {name}
              </a>
              {id === page && sections.length > 0 && (
                <div className="toc sections">
                  <nav aria-label="Sections of this chapter">
                    <i className="gone" aria-hidden="true" />
                    <i className="dot" aria-hidden="true" />
                    {sections.map(({ slug, name }, i) => (
                      <a key={slug} href={"#" + slug}>
                        <b>{mark && `${mark}.${i + 1}`}</b>
                        {name}
                      </a>
                    ))}
                  </nav>
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
}

/** A chapter, with the way to the one before and the one after: at the edges of the window and at its end. */
export function Chapter({ page, chapters, article }: { page: string; chapters: Chapter[]; article: string }) {
  const at = chapters.findIndex((one) => one.id === page);
  const [before, after] = [chapters[at - 1], chapters[at + 1]];
  return (
    <>
      <div className="reading" />
      <div className="paper">
        <article dangerouslySetInnerHTML={{ __html: article }} />
        <footer>
          {before && (
            <a className="prev" href={before.id + ".html"}>
              <small>Previous</small>
              {before.title}
            </a>
          )}
          {after && (
            <a className="next" href={after.id + ".html"}>
              <small>Next</small>
              {after.title}
            </a>
          )}
        </footer>
      </div>
      {before && (
        <a className="edge before" href={before.id + ".html"} aria-label={"Previous: " + before.title} title={before.title}>
          <ChevronLeft />
        </a>
      )}
      {after && (
        <a className="edge after" href={after.id + ".html"} aria-label={"Next: " + after.title} title={after.title}>
          <ChevronRight />
        </a>
      )}
    </>
  );
}
