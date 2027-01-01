/** The parts of the book, as its title page shows them. `plan.toml` has only the chapters, in the order of reading. */
export type Planned = { number: string; page: string; title: string; ready?: boolean };

const PARTS: [string, string[]][] = [
  ["Start", ["0", "1", "2"]],
  ["Basics", ["3", "4", "5", "6", "7", "8", "9", "10"]],
  ["Project", ["11"]],
  ["Going further", ["12", "13", "14", "15", "16", "17", "18"]],
  ["Production", ["19", "20", "21"]],
  ["Appendices", ["A", "B", "C", "D", "E", "F", "G"]],
];

export function parts(chapters: Planned[]) {
  const placed = new Set(PARTS.flatMap(([, numbers]) => numbers));
  const lost = chapters.find((one) => !placed.has(one.number));
  if (lost) throw Error(`chapter ${lost.number} of the book is in no part: name it in parts.ts`);
  return PARTS.map(([name, numbers]) => ({ name, chapters: chapters.filter((one) => numbers.includes(one.number)) })).filter(
    (part) => part.chapters.length,
  );
}

/** What the button says that leads back to where the reader was. `last`: the page that was read last. */
export function goOn(last: string | undefined, chapters: Planned[]) {
  const one = chapters.find((c) => c.ready && "book-" + c.page === last);
  if (!one) return;
  const what = /^[A-Z]$/.test(one.number) ? "appendix " + one.number : one.number === "0" ? "the introduction" : "chapter " + one.number;
  return { href: `${last}.html`, text: "Go on reading: " + what };
}

/** A page of one chapter: the title page and the whole book on one page are no place to go on from. */
export const isChapter = (page: string) => page.startsWith("book-") && page !== "book-print";
