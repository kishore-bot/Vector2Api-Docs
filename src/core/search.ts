import { others, root } from "./everyday";
import type { Section } from "./sections";

const STOP = new Set(
  "a about am an and any anyone are as at be been being but by can could did do does for from has have how i if in into is it its me my of on or our should so somebody some than that the their them then there these they this those to us use was way we were what when where which while who why will with would you your".split(" "),
);
/** What another form of a word counts, and what another word for the same thing counts. */
const FORM = 0.8;
const SAME = 0.55;
/** A word of the title counts like several words of the text. */
const TITLE = 4;
const BOOK = 0.8;

export type Options = {
  /** Hits in all. */
  most?: number;
  /** Hits of one page. */
  perPage?: number;
  /** The last word may be unfinished: it is also the start of words. */
  typing?: boolean;
  /** Only sections that hold every word. */
  every?: boolean;
};

/** Whole words. A name such as `module_call` counts as itself and as its parts. */
function words(text: string): string[] {
  const found = (text.toLowerCase().match(/[a-z0-9_.]*[a-z0-9]/g) ?? []).flatMap((word) => {
    const parts = word.split(/[_.]/).filter(Boolean);
    return parts.length > 1 ? [word, ...parts] : parts;
  });
  return found.filter((word) => !STOP.has(word)).map(stem);
}

function stem(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
}

/** The one search of the site, by words (BM25): Ctrl+K, the MCP server and Ask Vecto. `agent/vecto/guides.py` does the same as `find`. */
export class Index {
  private readonly counts: Map<string, number>[];
  private readonly sizes: number[];
  private readonly average: number;
  /** In how many sections a word stands. */
  private readonly spread = new Map<string, number>();
  /** The words of the guides by their root. */
  private readonly roots = new Map<string, string[]>();

  constructor(private readonly sections: Section[]) {
    this.counts = sections.map(({ title, section, body }) => {
      const count = new Map<string, number>();
      for (const word of words(body)) count.set(word, (count.get(word) ?? 0) + 1);
      for (const word of words(`${title} ${section}`)) count.set(word, (count.get(word) ?? 0) + TITLE);
      for (const word of count.keys()) this.spread.set(word, (this.spread.get(word) ?? 0) + 1);
      return count;
    });
    for (const word of this.spread.keys()) {
      const key = root(word);
      const same = this.roots.get(key);
      if (same) same.push(word);
      else this.roots.set(key, [word]);
    }
    this.sizes = this.counts.map((count) => [...count.values()].reduce((a, b) => a + b, 0));
    this.average = this.sizes.reduce((a, b) => a + b, 0) / Math.max(1, sections.length);
  }

  /** Best first, only real hits. */
  find(query: string, { most = 15, perPage = Infinity, typing = false, every = false }: Options = {}): Section[] {
    const last = query.toLowerCase().match(/[a-z0-9_.]*[a-z0-9]$/)?.[0] ?? "";
    const start = typing && last.length > 1 ? last : "";
    const whole = new Set(words(start ? query.trimEnd().slice(0, -last.length) : query));
    const scored = this.counts.map((count, i) => ({ i, score: this.score(count, i, whole, start, every) }));
    return this.choose(scored, most, perPage);
  }

  private choose(all: { i: number; score: number }[], most: number, perPage: number): Section[] {
    // The book explains what the guides say: to look something up, the guide comes first.
    const weigh = (i: number) => (this.sections[i].url.startsWith("book") ? BOOK : 1);
    const scored = all
      .filter(({ score }) => score > 0)
      .map(({ i, score }) => ({ i, score: score * weigh(i) }))
      .sort((a, b) => b.score - a.score || a.i - b.i);
    const pages = new Map<string, number>();
    const chosen: Section[] = [];
    for (const { i } of scored) {
      if (chosen.length === most) break;
      const page = this.sections[i].url.split("#")[0];
      const taken = pages.get(page) ?? 0;
      if (taken === perPage) continue;
      pages.set(page, taken + 1);
      chosen.push(this.sections[i]);
    }
    return chosen;
  }

  /**
   * Best first, for a whole question in everyday words: other forms of a word and other
   * words for the same thing count too, but less. One word of the question counts once.
   */
  answer(question: string, { most = 8, perPage = 3 }: Options = {}): Section[] {
    const asked = [...new Set(words(question))].map((word) => {
      const all = new Map<string, number>([[word, 1]]);
      const add = (one: string, worth: number) => {
        if (this.spread.has(one)) all.set(one, Math.max(worth, all.get(one) ?? 0));
      };
      for (const form of this.roots.get(root(word)) ?? []) add(form, FORM);
      for (const other of others(word)) for (const part of words(other)) add(part, SAME);
      return all;
    });
    const scored = this.counts.map((count, i) => {
      let score = 0;
      for (const all of asked) {
        let best = 0;
        for (const [word, worth] of all) {
          const times = count.get(word);
          if (times) best = Math.max(best, worth * this.weight(word, times, i));
        }
        score += best;
      }
      return { i, score };
    });
    return this.choose(scored, most, perPage);
  }

  private score(count: Map<string, number>, i: number, whole: Set<string>, start: string, every: boolean): number {
    let score = 0;
    for (const word of whole) {
      const times = count.get(word);
      if (times) score += this.weight(word, times, i);
      else if (every) return 0;
    }
    // A section with more of the asked words comes before one that only repeats one of them.
    if (whole.size) score *= Math.sqrt([...whole].filter((word) => count.has(word)).length / whole.size);
    if (!start) return score;
    // The word itself counts in full, words that only start with it count half.
    const finished = stem(start);
    let begun = 0;
    for (const [word, times] of count) {
      if (word === finished) begun += this.weight(word, times, i);
      else if (word.startsWith(start)) begun += this.weight(word, times, i) / 2;
    }
    // A stop word at the end is most often a finished one: it helps, but it is not demanded.
    return every && !begun && !STOP.has(start) ? 0 : score + begun;
  }

  private weight(word: string, times: number, i: number): number {
    const spread = this.spread.get(word) ?? 0;
    const rare = Math.log(1 + (this.sections.length - spread + 0.5) / (spread + 0.5));
    return (rare * times * 2.2) / (times + 1.2 * (0.25 + (0.75 * this.sizes[i]) / this.average));
  }
}

const indexes = new WeakMap<Section[], Index>();
/** The index of these sections, made once. */
export function indexOf(sections: Section[]): Index {
  let index = indexes.get(sections);
  if (!index) indexes.set(sections, (index = new Index(sections)));
  return index;
}
