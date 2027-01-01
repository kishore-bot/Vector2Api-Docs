// The 3D line of the start page: where things stand on the track, when the lamps change, and when it stays flat.
import { expect, test } from "bun:test";
import { halt, tall, wide, type Station } from "../src/features/home/model/track";
import { ARM, ARM_POST, ARM_TAIL, BASE, height, held, lamps, matrix, NOSE, project, ride, SIZE, slower, wants3d } from "../src/features/home/model/scene";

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

test("only slow frames in a row lower the resolution, never below the floor", () => {
  const run = (frames: [number, number][], from = 2) =>
    frames.reduce((now, [work, gap]) => slower(now, work, gap, 7), { ratio: from, late: 0 }).ratio;
  // A screen of 60 Hz alone, one hiccup, and two with a good frame between them: nothing happens.
  expect(run([[3, 7], [3, 40], [3, 7], [3, 40], [3, 7]])).toBe(2);
  expect(run(Array(4).fill([3, 40]))).toBeLessThan(2);
  expect(run(Array(4).fill([14, 7]))).toBeLessThan(2);
  expect(run(Array(40).fill([30, 80]), 0.75)).toBe(0.75);
  // The first frame of a ride (no gap) pays for setting up: it says nothing.
  expect(run(Array(9).fill([200, 0]))).toBe(2);
});

test("refused, the wagon stops before the barrier, and the barrier stands before the station", () => {
  for (const layout of [wide, tall])
    for (const stations of [refused, ["route", "caller"] as Station[]]) {
      const way = ride(layout, stations);
      const { barrier, wagon } = held(layout, way.stops.at(-1)!);
      expect(barrier).toBeLessThan(way.stops.at(-1)!);
      // The nose of the wagon is behind the barrier, and the wagon is still on the line.
      expect(wagon + NOSE * SIZE[layout.name]).toBeLessThan(barrier);
      expect(wagon).toBeGreaterThanOrEqual(0);
      expect(wagon).toBeLessThanOrEqual(way.end);
    }
});

test("the arm of the barrier slants away from the wagon: no part of it comes back to the nose", () => {
  for (const layout of [wide, tall]) {
    const way = ride(layout, refused);
    const { barrier, wagon } = held(layout, way.stops.at(-1)!);
    const { yaw, count, long, thick } = ARM[layout.name];
    // How far along the track, from the post, the block of the arm that lies furthest back reaches.
    const furthest = Math.min(...Array.from({ length: count }, (_, i) => (i * long - ARM_TAIL) * Math.sin(yaw))) - (thick / 2) * Math.SQRT2;
    expect(barrier + furthest).toBeGreaterThan(wagon + NOSE * SIZE[layout.name]);
    // And it closes the whole track: from the post to past the far side of the track, 21 wide.
    expect(ARM_POST - ((count - 1) * long - ARM_TAIL) * Math.cos(yaw)).toBeLessThan(-12);
  }
});
