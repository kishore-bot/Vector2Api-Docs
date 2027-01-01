// One search for Ctrl+K, the MCP server and Ask Vecto. Needs a build (dist/search.js).
import { expect, test } from "bun:test";
import { Index } from "../src/core/search";
import { parse } from "../src/core/sections";
import { searchDocs } from "../src/features/docs_mcp/model";
import { rank } from "../src/features/search/viewmodel/search";
import everyday from "./everyday.json";
import questions from "./questions.json";

const sections = parse(await Bun.file("dist/search.js").text());
const page = (title: string, section: string, body: string) => ({ title, section, body, url: title + "#" + section });
const small = [
  page("Database", "Pages", "rows and pages of a table, with module_call"),
  page("Locks", "Lease", "a lease ends by itself"),
  page("Locks", "Renew", "a lease can be renewed"),
  page("Locks", "Fence", "a lease has a fencing number"),
  page("Roles", "", "who may read which rows"),
];

test("whole words, names in parts, and s at the end", () => {
  const index = new Index(small);
  expect(index.find("module_call")[0].title).toBe("Database");
  expect(index.find("call a module")[0].title).toBe("Database");
  expect(index.find("row").length).toBe(2);
  // "ease" is only a part of "lease": no hit.
  expect(index.find("ease")).toEqual([]);
  expect(index.find("")).toEqual([]);
  expect(index.find("the and of")).toEqual([]);
});

test("the last word may be unfinished while somebody types", () => {
  const index = new Index(small);
  expect(index.find("fenc")).toEqual([]);
  expect(index.find("fenc", { typing: true })[0].section).toBe("Fence");
  expect(index.find("lease fenc", { typing: true })[0].section).toBe("Fence");
  // Only the last word.
  expect(index.find("fenc zzz", { typing: true })).toEqual([]);
});

test("limits: hits in all, and of one page", () => {
  const index = new Index(small);
  expect(index.find("lease")).toHaveLength(3);
  expect(index.find("lease", { most: 1 })).toHaveLength(1);
  expect(index.find("lease", { perPage: 2 })).toHaveLength(2);
});

test("the 30 questions find their page", () => {
  const index = new Index(sections);
  let exact = 0, right = 0;
  const missed: string[] = [];
  for (const { q, want } of questions) {
    if (!sections.some((s) => s.url === want)) throw Error("No such section: " + want);
    const hits = index.find(q, { most: 6, perPage: 2 }).map((s) => s.url);
    exact += +hits.includes(want);
    const found = hits.some((u) => u.split("#")[0] === want.split("#")[0]);
    right += +found;
    if (!found) missed.push(q + " -> " + hits.join(" "));
  }
  console.log("exact section", exact, "right page", right, "of", questions.length, missed);
  expect(exact).toBeGreaterThanOrEqual(20);
  expect(right).toBeGreaterThanOrEqual(26);
});

test("it is quick enough to run at each key", () => {
  const start = performance.now();
  const index = new Index(sections);
  const made = performance.now() - start;
  for (const { q } of questions) index.find(q, { typing: true });
  const each = (performance.now() - start - made) / questions.length;
  console.log("index", made.toFixed(0), "ms, search", each.toFixed(2), "ms");
  expect(made).toBeLessThan(400);
  expect(each).toBeLessThan(10);
});

test("Ctrl+K and the MCP server use it", () => {
  expect(rank(sections, "fencing num")[0].url).toStartWith("locks.html");
  expect(rank(sections, "").every((s) => !s.section)).toBe(true);
  const hits = searchDocs(sections, "How do I give a row with its children?");
  expect(hits.length).toBeGreaterThan(0);
  expect(hits.length).toBeLessThanOrEqual(8);
  expect(hits.map((h) => h.id.split("#")[0])).toContain("database.html");
  expect(Object.keys(hits[0]).sort()).toEqual(["excerpt", "id", "section", "title"]);
});

test("faults of the first version", async () => {
  const index = new Index(small);
  // Capital letters while typing.
  expect(index.find("Fenc", { typing: true })[0].section).toBe("Fence");
  // "this" is a stop word before its "s" is cut, and a word asked twice counts once.
  expect(index.find("this does")).toEqual([]);
  expect(index.find("lease lease renewed")[0].section).toBe("Renew");
  // An unfinished last word may look like a stop word: "wh" and "who", "to" and "token".
  const tokens = new Index([page("Login", "Tokens", "token for a caller"), page("B", "b", "nothing")]);
  expect(tokens.find("to", { typing: true })[0].section).toBe("Tokens");
  // The best 15 are taken after the rule "every word", not before.
  const many = [
    ...Array.from({ length: 40 }, (_, i) => page("Alpha alpha", "alpha " + i, "alpha alpha alpha")),
    page("Other", "both", "alpha stands here once, with many other words around it, and zebra too"),
  ];
  expect(rank(many, "alpha zebra").map((s) => s.section)).toEqual(["both"]);
  // One and many are the same word in both directions.
  expect(rank(small, "leases ends").map((s) => s.section)).toEqual(["Lease"]);
});

test("Ask Vecto gets the best section of the open page, when it is a hit", async () => {
  const { context } = await import("../src/features/assistant/server/context");
  const found = await context("How long may a lease be renewed?", "roles.html");
  expect(found.length).toBeLessThanOrEqual(8);
  expect(found[0].url).toStartWith("locks.html");
  for (const one of found) expect(one.body.length).toBeLessThanOrEqual(3500);
  const own = await context("Which rows may a caller see with only, and how is a cookie refreshed?", "roles.html");
  expect(own.some((s) => s.url.startsWith("roles.html"))).toBe(true);
  const none = await context("zzzz qqqq", "roles.html");
  expect(none).toEqual([]);
});

test("with an unfinished last word, the words before it are still demanded", () => {
  expect(rank(small, "zebra fenc")).toEqual([]);
  expect(rank(small, "lease fenc").map((s) => s.section)).toEqual(["Fence"]);
  // A trailing space or sign does not hide the word.
  expect(rank(small, "lease fence ").map((s) => s.section)).toEqual(["Fence"]);
});

test("Ask Vecto finds the guide of everyday questions and of follow-ups", async () => {
  const { context } = await import("../src/features/assistant/server/context");
  const missed: string[] = [];
  for (const { q, want, before } of everyday as { q: string; want: string[]; before?: string }[]) {
    const pages = (await context(q, "index.html", undefined, before)).map((one) => one.url.split(".html")[0]);
    if (!pages.some((page) => want.includes(page!))) missed.push(q + " -> " + pages.join(" "));
  }
  console.log("everyday questions missed:", missed);
  expect(missed.length).toBeLessThanOrEqual(2);
});

test("names that no guide knows", async () => {
  const { unknown } = await import("../src/core/names");
  const block = (code: string) => "x\n```python\n" + code + "\n```";
  expect(unknown(block("from vector2 import (\n    App,  # the app\n    Router as R,\n)\nfrom vector2.db import find\nfrom vector2 import db"))).toEqual(["Router"]);
  expect(unknown(block("from vector2 import Unit, find"))).toEqual(["Unit", "find from vector2 (import it from vector2.db)"]);
  expect(unknown(block("from vector2.magic import find"))).toEqual(["vector2.magic"]);
  // Only code counts, and only what comes from us.
  expect(unknown("from vector2 import Router\n" + block("from fastapi import Router"))).toEqual([]);
  // The guides themselves are the proof that the list is whole.
  for (const one of sections) expect([one.url, unknown(one.body)]).toEqual([one.url, []]);
});

test("a section with more of the words comes before one that repeats one of them", () => {
  const one = { url: "a.html", title: "A", section: "", body: "lease ".repeat(3) };
  const both = { url: "b.html", title: "B", section: "", body: "lease report and some other words here to fill it up" };
  const rest = ["c", "d", "e"].map((id) => ({ url: id + ".html", title: id, section: "", body: id === "c" ? "report of c" : "nothing of it in " + id }));
  expect(new Index([one, both, ...rest]).find("lease report")[0].url).toBe("b.html");
  expect(new Index([{ ...one, body: "two queries" }]).find("query").length).toBe(1);
});

test("a guide comes before a chapter of the book that says the same", () => {
  const same = (url: string) => ({ url, title: "Locks", section: "", body: "a lease may be renewed" });
  expect(new Index([same("book-12-later.html"), same("locks.html")]).find("lease")[0].url).toBe("locks.html");
});
