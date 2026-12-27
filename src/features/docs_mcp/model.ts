import type { Section } from "../../core/sections";
import { indexOf } from "../../core/search";

export function searchDocs(pages: Section[], query: string) {
  const hits = indexOf(pages).find(query, { most: 8, perPage: 3 });
  return hits.map((p) => ({
    id: p.url,
    title: p.title,
    section: p.section,
    excerpt: p.body.slice(0, 220),
  }));
}
export function readDocs(pages: Section[], id: string) {
  const page = pages.find((p) => p.url === id);
  return page && page.title + "\n" + page.body;
}
