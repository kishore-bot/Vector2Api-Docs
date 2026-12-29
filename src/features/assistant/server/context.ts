import { Index, indexOf } from "../../../core/search";
import { parse, type Section } from "../../../core/sections";

const MOST_LETTERS = 3500;
const MOST = 8;
/** Letters of all sections together: more costs more and hides the good ones. */
const ALL_LETTERS = 18_000;
const pageOf = (section: Section) => section.url.split("#")[0];
/** Every answer gets these: how an app, a route, a table and a database function look. */
const BASICS = ["start.html#a-first-app-by-hand", "handlers.html#units-and-paths", "database.html#a-model", "database.html#functions"];
let guides: Section[] | undefined;
let text = "";

/** The basics that `found` does not hold already. */
export const basics = (found: Section[]): Section[] =>
  (guides ?? []).filter((one) => BASICS.includes(one.url) && !found.some((other) => other.url === one.url));

/** All guides as one text, to look a name up. */
export const allGuides = () => (text ||= (guides ?? []).map((one) => one.body).join("\n"));

/** The sections of the guides that go to the provider with a question. */
export async function context(
  question: string,
  page: string,
  read = () => Bun.file("dist/search.js").text(),
  /** The question before: "and with a filter?" is about that one. */
  before = "",
) {
  // The example questions of Ask Vecto would win against the guides that answer them.
  guides ??= parse(await read()).filter(
    (one) => one.body && pageOf(one) !== "ask_ai.html",
  );
  const index = indexOf(guides);
  let found = index.answer(question, { most: MOST });
  if (before) {
    // Both in turn: the follow-up may be about something new, or about the same.
    const both = index.answer(before + " " + question, { most: MOST });
    found = [...new Set(both.flatMap((one, at) => (found[at] ? [one, found[at]] : [one])))].slice(0, MOST);
  }
  if (found.length && !found.some((one) => pageOf(one) === page)) {
    const own = new Index(guides.filter((one) => pageOf(one) === page));
    const [best] = own.find(question, { most: 1 });
    if (best) found[found.length - 1] = best;
  }
  let left = ALL_LETTERS;
  const kept: Section[] = [];
  for (const one of found) {
    const body = one.body.slice(0, MOST_LETTERS);
    if (body.length > left) continue;
    left -= body.length;
    kept.push({ ...one, body });
  }
  return kept;
}
