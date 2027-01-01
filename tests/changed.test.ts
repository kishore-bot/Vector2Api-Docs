// A listing marks the lines that are new since the chapter last showed this file.
import { expect, test } from "bun:test";
import { book } from "../src/features/book/model/book";
import { captions, changed } from "../src/features/book/model/listings";

const before = "import a\n\nclass X:\n    one = 1\n    two = 2\n";

test("only the new and the altered lines are marked; empty lines never", () => {
  expect(changed(before, "import a\nimport b\n\nclass X:\n    one = 1\n    two = 3\n")).toEqual([1, 5]);
  expect(changed(before, before)).toEqual([]);
  expect(changed(undefined, before)).toEqual([]);
});

test("a part of a file is compared as the lines that it shows", () => {
  expect(changed(before, "    one = 1\n    new = 0")).toEqual([1]);
});

test("a file that is new from top to bottom is not marked: all of it would be", () => {
  expect(changed(before, "x = 1\ny = 2\nz = 3")).toEqual([]);
});

test("the marks are empty boxes in the code, so copying gives the code alone", () => {
  const article = '<p><code>app.py</code></p>\n<div class="code"><pre tabindex="0"><code>a\nb</code></pre></div>';
  const made = captions(article, "1", [{ file: "app.py", changed: [1] }]);
  expect(made).toContain('<pre tabindex="0"><i class="lit" style="--n:1" aria-hidden="true"></i><code>');
});

test("the book marks lines somewhere, and never in the first listing of a file", async () => {
  const pages = await book();
  const marked = pages.flatMap((p) => p.listings ?? []).filter((l) => l.changed?.length);
  expect(marked.length).toBeGreaterThan(10);
  for (const page of pages) {
    const seen = new Set<string>();
    for (const one of page.listings ?? []) {
      if (!seen.has(one.file)) expect(one.changed ?? []).toEqual([]);
      seen.add(one.file);
    }
  }
});
