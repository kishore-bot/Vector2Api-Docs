import { expect, test } from "bun:test";
import { AssistantViewModel } from "../src/features/assistant/viewmodel/assistant";
import { EditorViewModel } from "../src/features/editor/viewmodel/editor";
import { guide } from "../src/features/guides/viewmodel/guide";
import { activeSection, progress } from "../src/features/guides/viewmodel/reading";
import { chart, ChartViewModel } from "../src/features/performance/viewmodel/chart";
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
  expect(progress(50, 200, 100)).toBe(0.5);
  expect(progress(9, 100, 100)).toBe(1);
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
  expect(model.shown.value.rows[0]).toEqual({ server: "Vector2API 1.0.0", value: "28,770", width: "100%" });
  const missing = chart({ load: "1-1", work: "not measured", metric: "latency" });
  expect(missing.works.has(missing.work)).toBe(true);
  model.choose({ metric: "memory" });
  expect(model.shown.value.hint).toContain("Smaller");
  expect(model.shown.value.target).toContain("At most 38 MB");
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

test("Vecto sends only when it is ready, not busy and the code is short", async () => {
  let asked = 0;
  let ready = false;
  const assistant = new AssistantViewModel({
    status: async () => ({ ready, label: "Local", model: "m" }),
    ask: async () => (asked++, { error: "Too many questions." }),
  });
  const question = { page: "a.html", question: "hi", code: "" };
  await assistant.refresh();
  expect(assistant.provider.value).toBe("Vecto is offline");
  expect(await assistant.ask(question)).toBe(false);
  ready = true;
  await assistant.refresh();
  expect(await assistant.ask({ ...question, code: "x".repeat(12001) })).toBe(false);
  const first = assistant.ask(question);
  expect(assistant.canSend.value).toBe(false);
  expect(await assistant.ask(question)).toBe(false);
  expect(await first).toBe(true);
  expect(asked).toBe(1);
  expect(assistant.reply.value.answer).toBe("Too many questions.");
  expect(assistant.canSend.value).toBe(true);
});
