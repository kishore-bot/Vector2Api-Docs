import { parse, type Section } from "../../../core/sections";

let sections: Section[] | undefined;
/** The sections of the guides that go to the provider with a question. */
export async function context(question: string, page: string) {
  sections ??= parse(await Bun.file("dist/search.js").text());
  const terms = [
    ...new Set(question.toLowerCase().match(/[a-z0-9_]{3,}/g) || []),
  ].filter(
    (t) =>
      ![
        "how",
        "can",
        "use",
        "the",
        "and",
        "with",
        "for",
        "what",
        "does",
        "create",
        "add",
        "show",
        "write",
      ].includes(t),
  );
  const ranked = sections
    .filter((g) => g.body)
    .map((g) => {
      const title = (g.title + " " + g.section).toLowerCase(),
        body = g.body.toLowerCase();
      const score = terms.reduce(
        (n, t) => n + (title.includes(t) ? 6 : body.includes(t) ? 1 : 0),
        g.url.split("#")[0] === page ? 3 : 0,
      );
      return { g, score };
    })
    .sort((a, b) => b.score - a.score);
  return ranked
    .filter((x) => x.score > 0)
    .slice(0, 5)
    .map(({ g }) => ({ ...g, body: g.body.slice(0, 3500) }));
}
