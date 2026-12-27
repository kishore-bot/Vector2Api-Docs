import type { Section } from "../../core/sections";

export function searchDocs(pages: Section[], query: string) {
  const terms = query.toLowerCase().split(/\s+/);
  return pages
    .map((p) => {
      const title = (p.title + " " + p.section).toLowerCase(),
        body = p.body.toLowerCase();
      return {
        id: p.url,
        title: p.title,
        section: p.section,
        excerpt: p.body.slice(0, 220),
        score: terms.reduce(
          (n, t) => n + (title.includes(t) ? 5 : body.includes(t) ? 1 : 0),
          0,
        ),
      };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}
export function readDocs(pages: Section[], id: string) {
  const page = pages.find((p) => p.url === id);
  return page && page.title + "\n" + page.body;
}
