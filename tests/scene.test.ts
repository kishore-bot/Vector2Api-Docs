// The 3D line of the start page: where things stand on the track, when the lamps change, and when it stays flat.
import { expect, test } from "bun:test";
import { halt, tall, wide, type Station } from "../src/features/home/model/track";
import { BASE, height, lamps, matrix, project, ride, slower, wants3d } from "../src/features/home/model/scene";

const good: Station[] = ["route", "caller", "rights", "limits", "types", "python", "answer"];
const bare: Station[] = ["route", "caller", "rights", "limits", "types", "database", "answer"];
const refused: Station[] = ["route", "caller", "rights"];

test("the main line lies where the flat line lies, so nothing moves when the scene takes over", () => {
  for (const name of ["route", "types", "database", "answer"] as const) {
    const [x, y] = wide.stations[name];
    expect(project(wide, BASE.wide, x, 0, y)).toEqual([x, y]);
  }
});

test("height goes up the screen, and only the branch of Python is raised", () => {
  const [x, y] = wide.stations.types;
  expect(project(wide, BASE.wide, x, 10, y)[1]).toBeLessThan(y - 6);
  for (const layout of [wide, tall]) {
    expect(height(layout, layout.stations.python)).toBeGreaterThan(20);
    expect(height(layout, layout.stations.database)).toBe(0);
    expect(height(layout, layout.stations.answer)).toBe(0);
  }
});

test("the ride passes the stations in order and stops where the flat train stops", () => {
  for (const layout of [wide, tall])
    for (const stations of [good, bare, refused]) {
      const { stops, end, at } = ride(layout, stations);
      expect([...stops].sort((a, b) => a - b)).toEqual(stops);
      expect(stops[0]).toBe(0);
      const parked = at(end);
      const [x, y] = halt(layout, stations).at;
      expect(Math.hypot(parked.x - x, parked.y - y)).toBeLessThan(6);
    }
});

test("on the straight the wagon points along the track and does not lean; in a bend it leans", () => {
  const { at, stops, end } = ride(wide, good);
  expect([at(100).yaw, at(100).lean, at(100).high]).toEqual([0, 0, 0]);
  const leans = Array.from({ length: 200 }, (_, i) => Math.abs(at((end * i) / 200).lean));
  expect(Math.max(...leans)).toBeGreaterThan(0.08);
  expect(at(stops[5]).high).toBeGreaterThan(20);
});

test("a lamp turns green when the wagon comes by, and red where the request is refused", () => {
  const way = ride(wide, refused);
  const start = lamps(refused, 403, way.stops, 0, false);
  expect([start.route, start.caller, start.rights, start.answer]).toEqual(["passed", "waiting", "waiting", "waiting"]);
  const half = lamps(refused, 403, way.stops, way.stops[1], false);
  expect([half.caller, half.rights]).toEqual(["passed", "waiting"]);
  const done = lamps(refused, 403, way.stops, way.end, true);
  expect([done.caller, done.rights, done.limits]).toEqual(["passed", "refused", "waiting"]);
  const all = ride(wide, good);
  expect(Object.values(lamps(good, 200, all.stops, all.end, true)).filter((l) => l === "passed").length).toBe(good.length);
});

test("the line stays flat without WebGL, with reduced motion, with the switch of the site and when data is saved", () => {
  const free = { webgl: true, reduce: false, still: false, save: false };
  expect(wants3d(free)).toBe(true);
  for (const one of ["webgl", "reduce", "still", "save"] as const)
    expect(wants3d({ ...free, [one]: one !== "webgl" })).toBe(false);
});

test("slow frames lower the resolution, never below the floor; a screen of 60 Hz alone does not", () => {
  expect(slower(2, 3, 16.7, 16.7)).toBe(2);
  expect(slower(2, 14, 16.7, 16.7)).toBeLessThan(2);
  expect(slower(2, 3, 40, 16.7)).toBeLessThan(2);
  expect(slower(0.75, 30, 80, 16.7)).toBe(0.75);
});

test("the graphics card sees each point where `project` says", () => {
  const box = { left: -40, top: -60, width: 1280, height: 320 };
  for (const layout of [wide, tall]) {
    const view = { pitch: BASE[layout.name].pitch + 2, shear: BASE[layout.name].shear - 0.03 };
    const m = matrix(layout, view, box);
    for (const [x, high, y] of [[40, 0, 164], [952, 28, 60], [200, 50, 500]]) {
      const clip = [0, 1].map((row) => m[row] * x + m[4 + row] * high + m[8 + row] * y + m[12 + row]);
      const [sx, sy] = project(layout, view, x, high, y);
      expect(clip[0]).toBeCloseTo(((sx - box.left) / box.width) * 2 - 1, 4);
      expect(clip[1]).toBeCloseTo(1 - ((sy - box.top) / box.height) * 2, 4);
    }
    const depth = (high: number, y: number) => m[6] * high + m[10] * y + m[14];
    expect(depth(0, 200)).toBeLessThan(depth(0, 100));
    expect(depth(30, 100)).toBeLessThan(depth(0, 100));
  }
});

// The first frame pays for setting up: it says nothing about how fast the card is.
test("the first frame of a ride never lowers the resolution", () => {
  expect(slower(1, 200, 0, 16.7)).toBe(1);
});
