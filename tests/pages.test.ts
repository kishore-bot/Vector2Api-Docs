// The pages of the site: none forgotten, none without a place, no dead link. Needs a build.
import { expect, test } from "bun:test";
import { symbols } from "../src/features/reference/model/symbols";
import { catalog, groups } from "../src/features/guides/model/catalog";
import { files, read } from "../src/features/guides/model/content";

test("every guide has a place in a named group", async () => {
  const pages = catalog(await files());
  expect(pages.filter((p) => p.group === "More guides").map((p) => p.id)).toEqual([]);
  const ids = pages.map((p) => p.id);
  expect(new Set(ids).size).toBe(ids.length);
});

test("no entry of the menu without a file", async () => {
  const there = (await files()).map((f) => f.replace(/\.md$/, ""));
  const lost = Object.values(groups).flat().map(([id]) => id).filter((id) => id !== "index" && !there.includes(id));
  expect(lost).toEqual([]);
});

test("no group is a wall", () => {
  for (const [name, items] of Object.entries(groups)) if (name !== "Tutorial") expect([name, items.length <= 12]).toEqual([name, true]);
});

test("no page links to a page, a heading or a file that is not there", async () => {
  const names = [...new Bun.Glob("*.html").scanSync("dist")];
  const text = new Map(await Promise.all(names.map(async (n) => [n, await Bun.file("dist/" + n).text()] as const)));
  const dead: string[] = [];
  for (const [name, html] of text) {
    // Code blocks show links as text: they are not links.
    const links = html.replace(/<pre[\s\S]*?<\/pre>/g, "");
    for (const [, target] of links.matchAll(/<a\b[^>]*? href="([^":]*)"/g)) {
      const [page, id] = target.split("#");
      const there = text.get(page || name);
      if (!there || (id && !there.includes(`id="${id}"`))) dead.push(name + " -> " + target);
    }
    for (const [, source] of links.matchAll(/<img\b[^>]*? src="([^":]*)"/g))
      if (!(await Bun.file("dist/" + source.split("?")[0]).exists())) dead.push(name + " -> " + source);
  }
  expect([...new Set(dead)]).toEqual([]);
});

test("every name of the API reference stands in its guide", async () => {
  const missing: string[] = [];
  for (const [name, , , guide] of symbols)
    if (!new RegExp(`(^|[^\\w])${name}\\b`).test(await read(guide))) missing.push(name + " -> " + guide);
  expect(missing).toEqual([]);
  expect(new Set(symbols.map(([name]) => name)).size).toBe(symbols.length);
});
