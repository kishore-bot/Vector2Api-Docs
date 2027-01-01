// The whole book on one page: every chapter, no address twice, and the links between chapters stay on the page.
import { expect, test } from "bun:test";
import { whole } from "../src/features/book/model/print";

test("ids get the name of their chapter, and links between chapters go to them", () => {
  const got = whole([
    { id: "book-a", article: '<h1 id="one">A</h1><h2 id="summary">S</h2><a href="#summary">here</a>' },
    { id: "book-b", article: '<h2 id="summary">S</h2><a href="book-a.html#summary">back</a> <a href="book-a.html">all</a> <a href="database.html#lock">guide</a> <a href="book.html">front</a>' },
  ]);
  expect(got.map((one) => one.article).join("")).toBe(
    '<h1 id="book-a--one">A</h1><h2 id="book-a--summary">S</h2><a href="#book-a--summary">here</a>' +
      '<h2 id="book-b--summary">S</h2><a href="#book-a--summary">back</a> <a href="#book-a">all</a> <a href="database.html#lock">guide</a> <a href="book.html">front</a>',
  );
});

test("the built page has every chapter once and no dead anchor", async () => {
  const html = await Bun.file("dist/book-print.html").text();
  const chapters = [...html.matchAll(/<section class="sheet" id="([\w-]+)"/g)].map((m) => m[1]);
  const single = [...new Bun.Glob("book-*.html").scanSync("dist")].map((f) => f.replace(".html", "")).filter((f) => f !== "book-print");
  expect(chapters.sort()).toEqual(single.sort());
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  const dead = [...html.replace(/<pre[\s\S]*?<\/pre>/g, "").matchAll(/<a\b[^>]*? href="#([^"]*)"/g)].map((m) => m[1]).filter((id) => !ids.includes(id));
  expect(dead).toEqual([]);
});
