/** The 3D line: the ground of the scene is the drawing of the flat line, `height` stands on it. Pure numbers, so that
 *  the view only has to draw them. */
import { corner, halt, way, type Layout, type Point, type Station } from "./track";

/** `pitch`: how far from above, in degrees. `shear`: how far from the side. */
export type View = { pitch: number; shear: number };
export const BASE: Record<Layout["name"], View> = { wide: { pitch: 40, shear: -0.24 }, tall: { pitch: 40, shear: -0.06 } };
/** How high the branch of Python runs. */
export const RAISED = 28;
const rad = (degrees: number) => (degrees * Math.PI) / 180;
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The ground line that stays where the flat drawing has it, whatever the view. */
const anchor = (layout: Layout) => (layout.name === "wide" ? layout.stations.route[1] : layout.height / 2);

/** Where a point of the scene is seen, in units of the drawing. `x` and `y` are those of the drawing. */
export function project(layout: Layout, view: View, x: number, high: number, y: number): Point {
  const a = anchor(layout);
  const squeeze = Math.sin(rad(view.pitch)) / Math.sin(rad(BASE[layout.name].pitch));
  return [x + view.shear * (y - a), a + (y - a) * squeeze - high * Math.cos(rad(view.pitch))];
}

/** The same as `project`, for the graphics card: `box` is the part of the drawing that the canvas covers. The order of
 *  the columns is that of WebGL. A point in front has the smaller depth. */
export function matrix(layout: Layout, view: View, box: { left: number; top: number; width: number; height: number }) {
  const a = anchor(layout);
  const squeeze = Math.sin(rad(view.pitch)) / Math.sin(rad(BASE[layout.name].pitch));
  const [w, h] = [2 / box.width, 2 / box.height];
  const [cos, sin] = [Math.cos(rad(view.pitch)), Math.sin(rad(view.pitch))];
  const deep = cos / Math.sin(rad(BASE[layout.name].pitch));
  const far = 1 / 2000;
  return new Float32Array([
    w, 0, 0, 0,
    0, cos * h, -sin * far, 0,
    view.shear * w, -squeeze * h, -deep * far, 0,
    (-view.shear * a - box.left) * w - 1, 1 - (a - a * squeeze - box.top) * h, a * deep * far, 1,
  ]);
}

/** Only the branch of Python is raised: as far as a point is from the main line toward its station. */
export function height(layout: Layout, [x, y]: Point) {
  const { python, route, database } = layout.stations;
  const [at, main, branch] = layout.name === "wide" ? [y, route[1], python[1]] : [x, database[0], python[0]];
  return RAISED * clamp((at - main) / (branch - main), 0, 1);
}

/** The points of a line with its corners rounded, as `path` draws it. */
export function rounded(points: Point[]): Point[] {
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [from, to] = corner(points[i - 1], points[i], points[i + 1]);
    const b = points[i];
    for (let n = 0; n <= 8; n++) {
      const t = n / 8, u = 1 - t;
      out.push([u * u * from[0] + 2 * u * t * b[0] + t * t * to[0], u * u * from[1] + 2 * u * t * b[1] + t * t * to[1]]);
    }
  }
  out.push(points.at(-1)!);
  return out;
}

export type Pose = { x: number; y: number; high: number; yaw: number; slope: number; lean: number };

/** A line that can be asked where it is after so many units. */
export function walk(layout: Layout, points: Point[]) {
  const line = rounded(points);
  const along = [0];
  for (let i = 1; i < line.length; i++)
    along.push(along[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const length = along.at(-1)!;
  const point = (distance: number): Point => {
    const d = clamp(distance, 0, length);
    let i = 1;
    while (i < line.length - 1 && along[i] < d) i++;
    const share = (d - along[i - 1]) / (along[i] - along[i - 1] || 1);
    return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * share, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * share];
  };
  /** The direction over a span, taken inside the line, so that it is also right at its ends. */
  const heading = (distance: number, span = 14) => {
    const d = clamp(distance, span, Math.max(span, length - span));
    const [a, b] = [point(d - span), point(d + span)];
    return { yaw: Math.atan2(b[1] - a[1], b[0] - a[0]), rise: height(layout, b) - height(layout, a), run: Math.hypot(b[0] - a[0], b[1] - a[1]) };
  };
  const at = (distance: number): Pose => {
    const [x, y] = point(distance);
    const now = heading(distance);
    let turn = heading(distance + 18).yaw - heading(distance - 18).yaw;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    return { x, y, high: height(layout, [x, y]), yaw: now.yaw, slope: Math.atan2(now.rise, now.run), lean: clamp(turn * 0.45, -0.3, 0.3) };
  };
  return { length, point, at };
}

/** The way of one request: how far along it each station is, and where the wagon comes to stand. */
export function ride(layout: Layout, stations: Station[]) {
  const line = walk(layout, way(layout, stations));
  const stops = stations.map((name) => {
    const [x, y] = layout.stations[name];
    let best = 0, near = Infinity;
    for (let d = 0; d <= line.length + 2; d += 2) {
      const [px, py] = line.point(d);
      const far = Math.hypot(px - x, py - y);
      if (far < near) [best, near] = [Math.min(d, line.length), far];
    }
    return best;
  });
  const short = Math.hypot(way(layout, stations).at(-1)![0] - halt(layout, stations).at[0], way(layout, stations).at(-1)![1] - halt(layout, stations).at[1]);
  return { stops, end: line.length - short, at: line.at, length: line.length };
}

export type Lamp = "waiting" | "passed" | "refused";
/** Half the length of the wagon: its nose is this far ahead of its middle. */
export const NOSE = 29;
/** How large the wagon is. On a phone it is seen from above, and larger so that it reads as a wagon. */
export const SIZE: Record<Layout["name"], number> = { wide: 1.18, tall: 1.3 };

/** Where things are when a request is refused at a station `stop` units along: the barrier just before it, and the
 *  wagon with its nose a little before the barrier. */
export function held(layout: Layout, stop: number) {
  const barrier = stop - 14;
  return { barrier, wagon: Math.max(0, barrier - NOSE * SIZE[layout.name] - 12) };
}

/** The arm of the barrier, `count` blocks red and white from a post that stands `ARM_POST` beside the track toward the
 *  reader; `ARM_TAIL` of it reaches behind the post. Down, it lies across the track. Beside a line that runs from side
 *  to side it slants ahead by `yaw`, away from the wagon: straight across it would be seen end on. */
export const ARM: Record<Layout["name"], { yaw: number; count: number; long: number; thick: number }> = {
  wide: { yaw: 0.35, count: 6, long: 12, thick: 11 },
  tall: { yaw: 0, count: 6, long: 10, thick: 10 },
};
export const [ARM_POST, ARM_TAIL] = [30, 6];

/** What each lamp shows when the wagon is `gone` units along, and at the end of the ride (`done`). */
export function lamps(stations: Station[], status: number, stops: number[], gone: number, done: boolean) {
  const all: Partial<Record<Station, Lamp>> = {};
  for (const name of ["route", "caller", "rights", "limits", "types", "python", "database", "answer"] as Station[]) all[name] = "waiting";
  stations.forEach((name, i) => {
    const refused = status >= 400 && i === stations.length - 1;
    if (done) all[name] = refused ? "refused" : "passed";
    else if (!refused && gone + NOSE >= stops[i]) all[name] = "passed";
  });
  return all as Record<Station, Lamp>;
}

/** The 3D line is a gift: where it could cost the reader anything, the flat line stays. */
export function wants3d(reader: { webgl: boolean; reduce: boolean; still: boolean; save: boolean }) {
  return reader.webgl && !reader.reduce && !reader.still && !reader.save;
}

/** The resolution for the next frame, and how many slow ones came in a row. `work`: time to draw, `gap`: time since
 *  the last frame, `refresh`: the shortest gap seen, so that a screen of 60 Hz does not count as slow. */
export function slower({ ratio, late }: { ratio: number; late: number }, work: number, gap: number, refresh: number) {
  // The first frame (`gap` 0) pays for setting up: it says nothing.
  if (!gap || !(work > 12 || (gap > refresh * 1.8 && gap < 200))) return { ratio, late: 0 };
  // One missed frame is a hiccup of the computer, not of the scene.
  return late < 3 ? { ratio, late: late + 1 } : { ratio: Math.max(0.75, ratio * 0.8), late: 0 };
}
