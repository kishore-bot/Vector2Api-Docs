// The browser side of Ask Vecto: what a reader sees, without a page.
import { expect, test } from "bun:test";
import type { Event, Question } from "../src/features/assistant/model/events";
import { AssistantViewModel, waiting } from "../src/features/assistant/viewmodel/assistant";
import { blocks } from "../src/features/assistant/viewmodel/markdown";

type Ask = (question: Question, on: (event: Event) => void, signal: AbortSignal) => Promise<void>;
const guides = [{ title: "Handlers", section: "", url: "handlers.html" }];
const done = (text: string): Event => ({ type: "done", text, guides, cut: false });
async function vecto(ask: Ask, ready = () => true) {
  const model = new AssistantViewModel({ status: async () => ({ ready: ready(), label: "Local", model: "m" }), ask });
  await model.refresh();
  return model;
}
const talk = (model: AssistantViewModel) => model.talks.value.at(-1)!;
/** A provider that waits until it is stopped. */
const waits: Ask = (_, on, signal) => {
  on({ type: "text", text: "Half" });
  return new Promise((_, no) => signal.addEventListener("abort", () => no(signal.reason)));
};

test("an answer grows, and then stands whole", async () => {
  const seen: string[] = [];
  const model = await vecto(async (_, on) => {
    on({ type: "stage", stage: "think", guides });
    for (const text of ["Use ", "a unit"]) on({ type: "text", text });
    on(done("Use a unit."));
  });
  model.talks.watch((t) => t.length && seen.push(t[0].stage + ":" + t[0].text));
  expect(model.ask("a.html", "  hi ", "")).toBe(true);
  await model.ended;
  expect(seen).toContain("think:Use ");
  expect(talk(model)).toMatchObject({ question: "hi", stage: "done", text: "Use a unit.", guides });
  expect([model.busy.value, model.canSend.value]).toEqual([false, true]);
});

test("not sent: offline, empty, too long, or while an answer is made", async () => {
  let asked = 0;
  let ready = false;
  const model = await vecto(async (_, __, signal) => (asked++, waits(_, () => {}, signal)), () => ready);
  expect(model.provider.value.state).toBe("offline");
  expect(model.ask("a.html", "hi", "")).toBe(false);
  ready = true;
  await model.refresh();
  expect(model.ask("a.html", "  ", "")).toBe(false);
  expect(model.ask("a.html", "x".repeat(1601), "")).toBe(false);
  expect(model.ask("a.html", "hi", "x".repeat(12001))).toBe(false);
  expect(model.problem.value).toContain("12,000");
  expect(model.ask("a.html", "hi", "")).toBe(true);
  expect(model.problem.value).toBe("");
  expect(model.ask("a.html", "again", "")).toBe(false);
  // Opening the dialog again while it works must not let a second question through.
  await model.refresh();
  expect(model.canSend.value).toBe(false);
  expect(asked).toBe(1);
  model.stop();
  await model.ended;
});

test("Stop keeps what is there, and a late word changes nothing", async () => {
  let late: (event: Event) => void = () => {};
  const model = await vecto((q, on, signal) => ((late = on), waits(q, on, signal)));
  model.ask("a.html", "hi", "");
  model.stop();
  late({ type: "text", text: " more" });
  await model.ended;
  late(done("other"));
  expect(talk(model)).toMatchObject({ stage: "stopped", text: "Half" });
  expect(model.canSend.value).toBe(true);
});

test("a new talk while the old one runs", async () => {
  const model = await vecto(waits);
  model.ask("a.html", "old", "");
  model.clear();
  await model.ended;
  expect(model.talks.value).toEqual([]);
  expect(model.ask("a.html", "new", "")).toBe(true);
  expect(talk(model).question).toBe("new");
  model.stop();
  await model.ended;
});

test("a fault keeps the text, and trying again asks the same in its place", async () => {
  const asked: Question[] = [];
  const model = await vecto(async (question, on) => {
    asked.push(question);
    if (asked.length > 1) return on(done("Good"));
    on({ type: "text", text: "Half" });
    on({ type: "error", error: "It broke." });
  });
  model.ask("a.html", "hi", "code");
  await model.ended;
  expect(talk(model)).toMatchObject({ stage: "failed", text: "Half", note: "It broke." });
  expect(await model.again("a.html")).toBe(true);
  await model.ended;
  expect(model.talks.value).toHaveLength(1);
  expect(asked[1]).toMatchObject({ question: "hi", code: "code", history: [] });
});

test("a limit counts down before the next try", async () => {
  const model = await vecto(async (_, on) => on({ type: "error", error: "Limit.", after: 1 }));
  model.ask("a.html", "hi", "");
  await model.ended;
  expect(await model.again("a.html")).toBe(false);
  await Bun.sleep(1100);
  expect(talk(model).after).toBe(0);
  expect(await model.again("a.html")).toBe(true);
  await model.ended;
});

test("a cut line and a server that is gone read differently", async () => {
  let up = true;
  const model = await vecto(async (_, on) => {
    if (up) on({ type: "text", text: "Half" });
    throw Error("network");
  }, () => up);
  model.ask("a.html", "hi", "");
  await model.ended;
  expect(talk(model).note).toContain("in the middle");
  up = false;
  await model.again("a.html");
  await model.ended;
  await Bun.sleep(0);
  expect(talk(model).note).toContain("still running");
  expect(model.provider.value.state).toBe("offline");
  // It comes back: "Try again" finds that out by itself.
  up = true;
  expect(await model.again("a.html")).toBe(true);
  await model.ended;
});

test("the last three answers go along, and none that failed", async () => {
  const asked: Question[] = [];
  const model = await vecto(async (question, on) => {
    asked.push(question);
    on(question.question === "bad" ? { type: "error", error: "x" } : done("a".repeat(5000)));
  });
  for (const q of ["1", "2", "bad", "3", "4", "5"]) {
    model.ask("a.html", q, "");
    await model.ended;
  }
  expect(asked.at(-1)!.history.map((t) => t.question)).toEqual(["2", "3", "4"]);
  expect(asked.at(-1)!.history.every((t) => t.answer.length === 4000)).toBe(true);
});

test("the words of a long wait change", () => {
  expect(new Set([0, 15, 40].map((s) => waiting("think", s))).size).toBe(3);
  expect(waiting("done", 0)).toBe("");
});

test("Markdown: what is written, also half of it", () => {
  const all = blocks("Use `x` and **y**.\nMore\n\n- one\n- two\n\n1. a\n\n## Head\n```python\na = 1\n\nb\n```\nEnd [db](database.md#pages) [bad](https://evil.example)");
  expect(all.map((b) => b.kind)).toEqual(["text", "list", "list", "heading", "code", "text"]);
  expect(all[1]).toMatchObject({ ordered: false, items: [[{ text: "one" }], [{ text: "two" }]] });
  expect(all[4]).toEqual({ kind: "code", language: "python", text: "a = 1\n\nb", open: false });
  const end = all[5] as Extract<(typeof all)[number], { kind: "text" }>;
  expect(end.spans[1]).toEqual({ kind: "link", text: "db", url: "database.html#pages" });
  expect(end.spans.at(-1)).toEqual({ kind: "text", text: " [bad](https://evil.example)" });
  expect(blocks("```py\nx = 1")).toEqual([{ kind: "code", language: "py", text: "x = 1", open: true }]);
  expect(blocks("````md\n```\nin\n```\n````")).toMatchObject([{ text: "```\nin\n```", open: false }]);
  expect(blocks("<img onerror=alert(1)>")).toEqual([{ kind: "text", spans: [{ kind: "text", text: "<img onerror=alert(1)>" }] }]);
  expect(blocks("")).toEqual([]);
});
