import type { Section } from "../../../core/sections";
import { state } from "../../../core/state";

const MOST = 15;

/** Every word must be there. A title counts more than a heading or the text. */
export function rank(sections: Section[], query: string) {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return sections
    .map((item) => {
      const fields = [item.title, item.section, item.body].map((s) =>
        s.toLowerCase(),
      );
      const scores = words.map(
        (w) => [10, 6, 1][fields.findIndex((f) => f.includes(w))] || 0,
      );
      return {
        item,
        score: scores.includes(0) ? 0 : scores.reduce((a, b) => a + b, 1),
      };
    })
    .filter((x) => x.score && (words.length || !x.item.section))
    .sort((a, b) => b.score - a.score)
    .slice(0, MOST)
    .map((x) => x.item);
}

export type Found = { hits: Section[]; message: string };

export class SearchViewModel {
  readonly found = state<Found>({ hits: [], message: "" });
  private sections: Section[] = [];
  private query = "";
  constructor(private load: () => Promise<Section[]>) {}

  async open() {
    if (!this.sections.length) {
      this.say("Loading guides…");
      try {
        this.sections = await this.load();
      } catch {
        return this.say("Search could not load. Reopen to retry.");
      }
    }
    this.type(this.query);
  }
  type(query: string) {
    this.query = query;
    const hits = rank(this.sections, query);
    this.found.value = {
      hits,
      message: hits.length ? "" : "No matches. Try a shorter term.",
    };
  }
  private say(message: string) {
    this.found.value = { hits: [], message };
  }
}
