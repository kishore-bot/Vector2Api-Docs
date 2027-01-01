// The start page: what it takes from the first guide, the live line with its recorded answers, and the map.
import { expect, test } from "bun:test";
import { renderToStaticMarkup as html } from "react-dom/server";
import { read } from "../src/features/guides/model/content";
import { quickstart } from "../src/features/home/model/home";
import { PROBES, probes } from "../src/features/home/model/probes";
import { halt, wide } from "../src/features/home/model/track";
import { columns } from "../src/features/home/model/map";
import { HomeView } from "../src/features/home/view/HomeView";

const real = quickstart(await read("start"));

test("the install command and the request come from the first guide", () => {
  expect(real.install).toMatch(/^uv venv --python 3\.15\nuv pip install "vector2api==2\.\d+\.\d+[a-z0-9]*"$/);
  expect([real.method, real.path, real.status, real.body]).toEqual(["GET", "/greetings/hello", "200", '{"message":"hello"}']);
});

test("a first guide without the request stops the build", () => {
  expect(() => quickstart("# Start\n")).toThrow("start.md");
});

test("the six requests of the live line are answered by the runs of the book", async () => {
  const six = await probes();
  expect(six.map((p) => [p.label, p.status, p.method, p.path, p.stations.at(-1)])).toEqual([
    ["A good one", 200, "GET", "/notes/1/loud", "answer"],
    ["Answered without Python", 200, "GET", "/notes/1", "answer"],
    ["Wrong type", 422, "GET", "/notes/x", "types"],
    ["No such row", 404, "GET", "/notes/9", "database"],
    ["No token", 401, "GET", "/notes", "caller"],
    ["No permission", 403, "GET", "/notes", "rights"],
  ]);
  expect(six[0].stations).toContain("python");
  expect(six[1].stations).not.toContain("python");
  expect(JSON.parse(six[4].body).error.code).toBe("E_UNAUTHORIZED");
});

// The room under the line is that of the tallest answer: one long answer would leave a hole under all the others.
test("no answer of the live line is more than a few lines, and none so wide that it breaks", async () => {
  for (const one of await probes()) {
    const lines = one.body.split("\n");
    expect([one.id, lines.length <= 10, Math.max(...lines.map((l) => l.length)) <= 68]).toEqual([one.id, true, true]);
    expect(() => JSON.parse(one.body)).not.toThrow();
  }
});

test("the train stops before the last station, not on it", async () => {
  for (const one of await probes()) {
    const end = wide.stations[one.stations.at(-1)!];
    const [x, y] = halt(wide, one.stations).at;
    expect(Math.hypot(end[0] - x, end[1] - y)).toBeGreaterThanOrEqual(52);
  }
});

test("a request that no run recorded, or with another number, stops the build", async () => {
  await expect(probes([{ ...PROBES[0], name: "nothing" }])).rejects.toThrow("nothing");
  await expect(probes([{ ...PROBES[0], status: 201 }])).rejects.toThrow("201");
});

const page = (id: string, group: string) => ({ id, group, title: id.toUpperCase() });

test("the map has each page once, on the line of its group, and forgets no group", () => {
  const pages = [page("index", "Getting started"), page("start", "Getting started"), page("cors", "Web"), page("x", "A new group")];
  const lines = columns(pages).flat();
  expect(lines.map((l) => [l.group, l.line, l.stations.map((s) => s.id)])).toEqual([
    ["Getting started", "start", ["start"]],
    ["Web", "web", ["cors"]],
    ["A new group", "neutral", ["x"]],
  ]);
});

test("the start page says what it is, shows the line and the map, and keeps the policy", async () => {
  const pages = [page("start", "Getting started"), page("book-01-start", "The book"), page("cors", "Web")];
  const view = html(HomeView({ start: real, snippets: ["INSTALL", "APP"], probes: await probes(), pages }));
  for (const needed of ["<h1>", "INSTALL", "APP", "/notes/1/loud", "book.html", "start.html", "book-01-start.html", "cors.html", "about.html", "contact.html", 'id="code-signing"', "CODE_SIGNING.md", "PRIVACY.md"])
    expect(view).toContain(needed);
  // It is complete without any script: the good answer stands there.
  expect(view).toContain("BUY MILK");
});
