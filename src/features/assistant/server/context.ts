import { Index, indexOf } from "../../../core/search";
import { parse, type Section } from "../../../core/sections";

const MOST_LETTERS = 3500;
const pageOf = (section: Section) => section.url.split("#")[0];
let guides: Section[] | undefined;

/** The sections of the guides that go to the provider with a question. */
export async function context(question: string, page: string, read = () => Bun.file("dist/search.js").text()) {
  // The example questions of Ask Vecto would win against the guides that answer them.
  guides ??= parse(await read()).filter(
    (one) => one.body && pageOf(one) !== "ask_ai.html",
  );
  const found = indexOf(guides).find(question, { most: 5, perPage: 2 });
  if (found.length && !found.some((one) => pageOf(one) === page)) {
    const own = new Index(guides.filter((one) => pageOf(one) === page));
    const [best] = own.find(question, { most: 1 });
    if (best) found[found.length - 1] = best;
  }
  return found.map((one) => ({ ...one, body: one.body.slice(0, MOST_LETTERS) }));
}
