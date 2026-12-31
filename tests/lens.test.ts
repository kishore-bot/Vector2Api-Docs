// The glass: how far its edge bends the light, and the map that the browser gets.
import { expect, test } from "bun:test";
import { bend, map } from "../src/core/lens";

const pane = { width: 200, height: 80, radius: 30, edge: 20, depth: 50 };

test("the edge bends the light, the flat middle does not", () => {
  expect(bend(0, pane)).toBe(0);
  expect(bend(1, pane)).toBe(0);
  const ways = [0.05, 0.2, 0.5, 0.9].map((t) => bend(t, pane));
  expect(ways.every((way) => way > 0 && way < pane.depth * 2)).toBe(true);
  expect(ways[1]).toBeGreaterThan(ways[2]);
  expect(ways[2]).toBeGreaterThan(ways[3]);
});

test("the map points inwards at each side and is grey in the middle and outside", () => {
  const { pixels, columns, rows, most } = map(pane);
  expect([columns, rows]).toEqual([200, 80]);
  expect(most).toBeGreaterThan(0);
  const at = (x: number, y: number) => [...pixels.slice((y * columns + x) * 4, (y * columns + x) * 4 + 2)];
  expect(at(100, 40)).toEqual([128, 128]);
  expect(at(0, 0)).toEqual([128, 128]);
  expect(at(3, 40)[0]).toBeGreaterThan(140);
  expect(at(196, 40)[0]).toBeLessThan(116);
  expect(at(100, 3)[1]).toBeGreaterThan(140);
  expect(at(100, 76)[1]).toBeLessThan(116);
});

test("a coarser map has the same size on the page", () => {
  const { columns, rows, pixels } = map(pane, 2);
  expect([columns, rows, pixels.length]).toEqual([100, 40, 16000]);
});
