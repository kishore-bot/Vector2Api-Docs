// The title page of the book: its parts, and what "Go on reading" says.
import { expect, test } from "bun:test";
import { renderToStaticMarkup as html } from "react-dom/server";
import { book } from "../src/features/book/model/book";
import { goOn, isChapter, parts } from "../src/features/book/model/parts";
import { TitleView } from "../src/features/book/view/TitleView";

const pages = await book();
const planned = pages[0].planned!;

test("each chapter of the plan is in exactly one part, and the order of reading stays", () => {
  const made = parts(planned);
  expect(made.map((p) => p.name)).toEqual(["Start", "Basics", "Project", "Going further", "Production", "Appendices"]);
  expect(made.flatMap((p) => p.chapters)).toEqual(planned);
});

test("a chapter that no part takes stops the build", () => {
  expect(() => parts([...planned, { number: "22", page: "22-more", title: "More", ready: true }])).toThrow("22");
});

test("going on reading names the chapter, and only a chapter that is there", () => {
  expect(goOn("book-07-data", planned)).toEqual({ href: "book-07-data.html", text: "Go on reading: chapter 7" });
  expect(goOn("book-b-settings", planned)?.text).toBe("Go on reading: appendix B");
  expect(goOn("book-00-intro", planned)?.text).toBe("Go on reading: the introduction");
  expect(goOn("book-99-none", planned)).toBeUndefined();
  expect(goOn(undefined, planned)).toBeUndefined();
});

test("the title page has the book and every chapter as a link, without any script", () => {
  const view = html(TitleView({ chapters: planned, intro: "Read it from the front." }));
  for (const one of planned) expect(view).toContain(`book-${one.page}.html`);
  for (const needed of ["<h1>", "Read it from the front.", "Start reading", "Going further", "Appendices"])
    expect(view).toContain(needed);
});

test("the whole book on one page is no place to go on from", () => {
  expect(isChapter("book-07-data")).toBe(true);
  expect(isChapter("book-print")).toBe(false);
  expect(isChapter("book")).toBe(false);
});
