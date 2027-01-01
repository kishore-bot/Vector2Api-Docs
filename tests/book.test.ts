// The chapters of the book are made from the folders of `book/`: they show only files that are there and answers that came.
import { expect, test } from "bun:test";
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { book } from "../src/features/book/model/book";
import { captions } from "../src/features/book/model/listings";

const SAMPLE = "tests/sample-book/";

/** The sample with one file changed (or removed), in a folder of its own. */
async function broken(path: string, change: (text: string) => string | null) {
  const folder = (await mkdtemp(join(tmpdir(), "book-"))).replaceAll("\\", "/") + "/";
  await cp(SAMPLE, folder, { recursive: true });
  const text = await Bun.file(folder + path).text();
  const next = change(text);
  if (next === null) await rm(folder + path);
  else await Bun.write(folder + path, next);
  return book(folder);
}

test("sample: contents, then the ready chapters; the others are named and not linked", async () => {
  const pages = await book(SAMPLE);
  expect(pages.map((p) => [p.id, p.title])).toEqual([
    ["book", "Contents"],
    ["book-00-intro", "Introduction"],
    ["book-01-start", "1. Start"],
  ]);
  const [contents, intro, start] = pages.map((p) => p.text);
  expect(contents).toContain("[1. Getting started](book-01-start.md)");
  // Not "- 2. ...": that is a numbered list inside a list.
  expect(contents).toContain("- 2\\. Project: a link shortener (not written yet)");
  expect(contents).toContain("- A\\. Markers (not written yet)");
  expect(contents).not.toContain("book-02-project.md");
  expect(intro).toStartWith("# Introduction\n");
  expect(start).toStartWith("# 1. Getting started\n");
});

test("sample: directives bring in the files and what was seen", async () => {
  const text = (await book(SAMPLE))[2].text;
  expect(text).toContain("`app.py`\n\n```python\nfirst = 1\nsecond = 2\nthird = 3\n```");
  expect(text).toContain("`app.py`, lines 2 to 3\n\n```python\nsecond = 2\nthird = 3\n```");
  expect(text).toContain("```bash\nvector2 check\n```\n\n```text\nok\n```");
  expect(text).toContain("The first answer.\n\n```bash\ncurl -k https://127.0.0.1:8443/hello\n```\n\n```text\nHTTP 200");
  expect(text).not.toContain("{{");
});

const ch = "ch01/";
const fails: [string, string, (t: string) => string | null, string][] = [
  ["a missing file", "text.md", (t) => t.replace("app/app.py}}", "app/none.py}}"), "none.py"],
  ["lines past the end", "text.md", (t) => t.replace("2-3", "2-4"), "lines=2-4"],
  ["lines backwards", "text.md", (t) => t.replace("2-3", "3-2"), "lines=3-2"],
  ["an unknown call", "text.md", (t) => t.replace('"check"', '"nothing"'), "nothing"],
  ["a directive with a typing mistake", "text.md", (t) => t.replace("{{file app/app.py}}", "{{fil app/app.py}}"), "{{fil"],
  ["code written by hand", "text.md", (t) => t + "\n```python\nx = 1\n```\n", "by hand"],
  ["two calls with one name", "seen.json", (t) => t.replace('"wrong"', '"check"'), "check"],
  ["a file changed after the run", "app/app.py", (t) => t + "fourth = 4\n", "run it again"],
  ["answers changed by hand", "seen.json", (t) => t.replace('"ok"', '"OK"'), "run it again"],
  ["a run that did not end well", "ran.json", () => null, "ran.json"],
  ["a ready chapter without text", "text.md", () => null, "text.md"],
];
for (const [what, file, change, says] of fails)
  test("sample: " + what + " stops the build", () => {
    expect(broken(ch + file, change)).rejects.toThrow(says);
  });

test("the book of the site", async () => {
  const pages = await book();
  expect(pages.map((p) => p.id).slice(0, 3)).toEqual(["book", "book-00-intro", "book-01-start"]);
  for (const { id, text } of pages)
    expect([id, /undefined|\[object|\/mnt\/|\/opt\/|\/root\/|\/home\/|\/tmp\/|kisho|\{\{/.exec(text)?.[0]]).toEqual([id, undefined]);
  // A chapter has 1,200 to 2,500 words, what it brings in counted too.
  const words = (id: string) => pages.find((p) => p.id === id)!.text.split(/\s+/).filter(Boolean).length;
  expect(words("book-01-start")).toBeGreaterThanOrEqual(1200);
  expect(words("book-01-start")).toBeLessThanOrEqual(2500);
});

test("listings are numbered by the build, and code that is wrong on purpose says so", async () => {
  const chapter = (await book()).find((p) => p.id === "book-04-engine")!;
  expect(chapter.number).toBe("4");
  expect(chapter.listings!.map((l) => [l.file, l.mark])).toEqual([
    ["app.py", undefined], ["app.py", undefined], ["app.py", "does not start"], ["app.py", "does not start"], ["app.py", "does not start"],
  ]);
});

test("a file and its code become one listing with a caption", () => {
  const block = '<div class="code"><div class="bar"></div><pre><code>x</code></pre></div>';
  const article = `<p><code>app.py</code></p>\n${block}<p><code>app.py</code>, lines 2 to 3</p>\n${block}<p><code>other</code></p>`;
  const made = captions(article, "4", [{ file: "app.py" }, { file: "app.py", mark: "does not start" }]);
  expect(made).toContain('<figure class="listing"><figcaption><span>Listing 4-1: <code>app.py</code></span></figcaption>' + block + "</figure>");
  expect(made).toContain('<figure class="listing wrong"><figcaption><span>Listing 4-2: <code>app.py</code>, lines 2 to 3</span><em>does not start</em></figcaption>');
  expect(made).toContain("<p><code>other</code></p>");
  expect(() => captions("<p>none</p>", "4", [{ file: "app.py" }])).toThrow("app.py");
});
