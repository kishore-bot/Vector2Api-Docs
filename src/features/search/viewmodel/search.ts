import { indexOf } from "../../../core/search";
import type { Section } from "../../../core/sections";
import { state } from "../../../core/state";

const MOST = 15;

/** An empty query shows the pages. Else every word must be there; the last one may be unfinished. */
export function rank(sections: Section[], query: string) {
  if (!query.trim()) return sections.filter((one) => !one.section).slice(0, MOST);
  return indexOf(sections).find(query, { typing: true, every: true, most: MOST });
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
