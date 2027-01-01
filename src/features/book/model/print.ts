/** The chapters put one after the other on one page. Two chapters may have the same heading, so each address gets the
 *  name of its chapter, and a link from chapter to chapter stays on the page. */
export function whole<T extends { id: string; article: string }>(chapters: T[]): T[] {
  const here = new Set(chapters.map((one) => one.id));
  return chapters.map((one) => ({
    ...one,
    article: one.article.replace(/( id="| href="#)([^"]+)"/g, `$1${one.id}--$2"`).replace(
      / href="(book-[\w-]+)\.html(?:#([^"]+))?"/g,
      (all, id: string, part?: string) => (here.has(id) ? ` href="#${id}${part ? "--" + part : ""}"` : all),
    ),
  }));
}
