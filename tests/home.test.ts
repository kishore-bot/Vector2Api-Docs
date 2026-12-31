// The home page: what it takes from the first guide, the dot display and its steps.
import { expect, test } from "bun:test";
import { renderToStaticMarkup as html } from "react-dom/server";
import { read } from "../src/features/guides/model/content";
import { flow, quickstart } from "../src/features/home/model/home";
import { screen } from "../src/features/home/model/matrix";
import { HomeView } from "../src/features/home/view/HomeView";
import { DisplayViewModel } from "../src/features/home/viewmodel/display";

const real = quickstart(await read("start"));

test("the install command and the request come from the first guide", () => {
  expect(real.install).toBe('uv venv --python 3.15\nuv pip install "vector2api==2.0.0b2"');
  expect([real.method, real.path, real.status, real.body]).toEqual([
    "GET", "/greetings/hello", "200", '{"message":"hello"}',
  ]);
});

test("a first guide without the request stops the build", () => {
  expect(() => quickstart("# Start\n")).toThrow("start.md");
});

test("the screen has one part for each step, and no line too wide for a phone", () => {
  const drawn = screen(real);
  expect(drawn.parts.length).toBe(flow.length);
  expect(drawn.width).toBeLessThanOrEqual(100);
  expect(drawn.parts.every((dots) => dots.startsWith("M"))).toBe(true);
});

test("a character without dots is an error, not a hole", () => {
  expect(() => screen({ ...real, path: "/§" })).toThrow("§");
});

function player() {
  const waiting: (() => void)[] = [];
  const model = new DisplayViewModel(3, (run) => {
    waiting.push(run);
    return () => waiting.splice(waiting.indexOf(run), 1);
  });
  return { model, waiting, tick: () => waiting.shift()?.() };
}

test("the display starts complete and plays from the request to the answer", () => {
  const { model, tick, waiting } = player();
  expect(model.at.value).toBe(2);
  model.send(false);
  expect(model.at.value).toBe(0);
  tick();
  tick();
  expect(model.at.value).toBe(2);
  expect(waiting).toEqual([]);
});

test("a step by hand stops the play and stays inside the steps", () => {
  const { model, waiting } = player();
  model.send(false);
  model.go(9);
  expect(model.at.value).toBe(2);
  expect(waiting).toEqual([]);
  model.go(-1);
  expect(model.at.value).toBe(0);
});

test("with reduced motion, sending shows the whole way at once", () => {
  const { model, waiting } = player();
  model.go(0);
  model.send(true);
  expect(model.at.value).toBe(2);
  expect(waiting).toEqual([]);
});

test("the home page says what it is, how to install it and what the request answers", () => {
  const page = html(HomeView({ start: real, snippets: ["INSTALL", "APP"], tutorial: [["tutorial-01", "A first route"]] }));
  for (const needed of ["<h1>", "INSTALL", "APP", "/greetings/hello", "tutorial-01.html", "handlers.html", "modules.html", "studio.html", "performance.html", 'id="code-signing"', "CODE_SIGNING.md", "PRIVACY.md"])
    expect(page).toContain(needed);
});

test("next after the answer starts again at the request, so the button always does something", () => {
  const { model } = player();
  model.next();
  expect(model.at.value).toBe(0);
  model.next();
  expect(model.at.value).toBe(1);
});
