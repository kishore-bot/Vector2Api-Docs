import { expect, test } from "bun:test";
import { EditorViewModel } from "../src/features/editor/viewmodel/editor";
import { guide } from "../src/features/guides/viewmodel/guide";
import { activeSection } from "../src/features/guides/viewmodel/reading";
import { chart, ChartViewModel } from "../src/features/performance/viewmodel/chart";
import { early } from "../src/features/preferences/model/preferences";
import { PreferencesViewModel } from "../src/features/preferences/viewmodel/preferences";
import { filterSymbols } from "../src/features/reference/viewmodel/filter";
import { SearchViewModel } from "../src/features/search/viewmodel/search";
import { DemoViewModel } from "../src/features/studio/viewmodel/demo";

test("a guide gives its article, contents and sections", () => {
  const text = "# Jobs\nIntro [db](database.md#a)\n## Run\none\n## Run\n```python\nx\n```";
  const made = guide({ title: "Jobs", url: "jobs.html" }, text, (code, lang) => `[${lang}:${code}]`);
  expect(made.toc.map((t) => t.slug)).toEqual(["run", "run-1"]);
  expect(made.article).toContain('href="database.html#a"');
  expect(made.article).toContain("[python:x]");
  expect(made.sections.map((s) => s.url)).toEqual(["jobs.html", "jobs.html#run", "jobs.html#run-1"]);
});

test("the active section is the last one above the line", () => {
  expect(activeSection([-300, 20, 129, 130])).toBe(2);
  expect(activeSection([500, undefined])).toBe(-1);
});

test("search loads once, needs every word and tells when it finds nothing", async () => {
  let loads = 0;
  const page = (title: string, section: string, body: string) => ({ title, section, body, url: title + section });
  const search = new SearchViewModel(async () => {
    loads++;
    return [page("Database", "", "rows"), page("Roles", "Rows", "who sees"), page("Roles", "", "text")];
  });
  await search.open();
  expect(search.found.value.hits).toHaveLength(2);
  search.type("rows");
  expect(search.found.value.hits.map((h) => h.url)).toEqual(["RolesRows", "Database"]);
  search.type("rows nothing");
  expect(search.found.value).toEqual({ hits: [], message: "No matches. Try a shorter term." });
  await search.open();
  expect(loads).toBe(1);
});

test("a failed load of search can be tried again", async () => {
  let fail = true;
  const search = new SearchViewModel(async () => {
    if (fail) throw Error("offline");
    return [{ title: "A", section: "", body: "", url: "a" }];
  });
  await search.open();
  expect(search.found.value.message).toContain("Reopen to retry");
  fail = false;
  await search.open();
  expect(search.found.value.hits).toHaveLength(1);
});

test("the chart moves to work that was measured under the load", () => {
  const model = new ChartViewModel({ load: "1-32", work: "One task", metric: "rate" });
  expect(model.shown.value.rows[1]).toMatchObject({ server: "Go", value: "7,287" });
  expect(model.shown.value.against).toBe("2.0: 23,962. Go: 7,287. 2.0 is better here.");
  const missing = chart({ load: "1-1", work: "not measured", metric: "latency" });
  expect(missing.works.has(missing.work)).toBe(true);
  model.choose({ metric: "memory" });
  expect(model.shown.value.hint).toContain("Smaller");
  expect(model.shown.value.against).toBe("2.0: 29. Go: 13. Go is better here.");
});

test("the simulation finds order 1 and no other", () => {
  const demo = new DemoViewModel();
  demo.send(2);
  expect(demo.answer.value).toEqual({ status: "404 Not Found", body: "there is no order 2" });
  demo.choose("list");
  expect(demo.answer.value?.status).toBe("Response");
  demo.send(NaN);
  expect(demo.answer.value?.status).toBe("200 OK");
});

test("symbols, preferences and the editor", () => {
  expect(filterSymbols(["@query", "@db", "Model"], " Q ")).toEqual({ shown: [true, false, false], count: "1 matching symbol" });
  const saved: string[] = [];
  const preferences = new PreferencesViewModel((n) => n === "large", (n, on) => void saved.push(n + on));
  preferences.toggle("light");
  preferences.toggle("large");
  expect(saved).toEqual(["lighttrue", "largefalse"]);
  const editor = new EditorViewModel();
  editor.took("sh");
  expect(editor.fileName).toBe("example.sh");
  editor.took("rust");
  expect(editor.fileName).toBe("example.txt");
  expect([editor.mustAsk("", "a"), editor.mustAsk("a", "a"), editor.mustAsk("b", "a")]).toEqual([false, false, true]);
});

// The class must be on the page before the first paint: set later, the chapter jumps to the side.
test("a folded contents of the book is folded before the page is drawn", () => {
  const html = { className: "" };
  new Function("document", "localStorage", early)({ documentElement: html }, { folded: "1", large: "0" });
  expect(html.className).toBe("folded");
});
