/** What stands on the ground: the track, the platforms with their lamps, the two buildings, the wagon and the barrier. */
import { height, rounded, walk, type Lamp, type Pose } from "../../model/scene";
import { piecesOf, way, type Layout, type Piece, type Station } from "../../model/track";
import type { Colour, Item, Mesh } from "./gl";
import { band, cube, put, roof, tube, within } from "./shapes";

export type Palette = Record<"bg" | "text" | "muted" | "line" | "edge" | "raise" | "solid" | "c" | "ok" | "no", Colour>;
export const mix = (a: Colour, b: Colour, share: number) => a.map((v, i) => v + (b[i] - v) * share) as Colour;
const WHITE: Colour = [1, 1, 1];
/** The top of the track above the ground: the wagon runs on it. */
export const RAIL = 6;

/** Where the signal of a station stands, where it is not at its back left: clear of the building. */
const SIGNALS: Partial<Record<Station, [number, number]>> = { python: [-38, -2], database: [-27, -8] };
/** How much shorter a thing looks from front to back than from side to side: we look at it from above at an angle. */
const FLAT = 0.64;
/** Where the buildings stand, seen from their stations, and how large they are. */
const SITES = {
  wide: { python: [0, -28], database: [4, -35], size: 1.08 },
  tall: { python: [50, -28], database: [56, 40], size: 0.86 },
} as const;

export function world(layout: Layout, make: (points: number[][]) => Mesh, palette: Palette) {
  const [box, drum, ridge] = [make(cube()), make(tube()), make(roof())];
  const dark = palette.bg[0] < 0.5;
  const shade = mix(palette.bg, [0, 0, 0], dark ? 0.34 : 0.1);
  const stone = mix(palette.raise, palette.muted, dark ? 0.18 : 0.06);
  const shadows: Item[] = [];
  const still: Item[] = [];
  const add = (mesh: Mesh, colour: Colour, at: Float32Array) => still.push({ mesh, colour, at });
  const cast = (mesh: Mesh, x: number, y: number, size: number[], yaw = 0) =>
    shadows.push({ mesh, colour: shade, flat: true, at: put([x + 8, 0, y + 4], [size[0], 0.01, size[1]], yaw) });

  const bands = new Map<Piece, Mesh>();
  for (const [name, points] of Object.entries(layout.pieces) as [Piece, [number, number][]][]) {
    const line = walk(layout, points);
    const fine = rounded(points);
    // Short steps, so that a ramp rises evenly.
    const dense = fine.slice(1).flatMap((b, i) => {
      const a = fine[i];
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12);
      return Array.from({ length: n }, (_, k): [number, number] => [a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n]);
    });
    dense.unshift(fine[0]);
    const high = (p: [number, number]) => height(layout, p);
    add(make(band(dense, high, 21, 0, 2.5)), stone, put([0, 0, 0]));
    shadows.push({ mesh: make(band(dense.map(([x, y]) => [x + 8, y + 5]), () => 0, 20, 0, 0)), colour: shade, flat: true, at: put([0, 0, 0]) });
    bands.set(name, make(band(dense, high, 9, 2.5, RAIL)));
    // Sleepers, and pillars where the line is raised.
    for (let d = 9; d < line.length; d += 17) {
      const { x, y, high: h, yaw, slope } = line.at(d);
      add(box, mix(stone, palette.bg, 0.35), put([x, h + 2.4, y], [5, 1.2, 25], yaw, slope));
    }
    for (let d = 40; d < line.length - 20; d += 46) {
      const { x, y, high: h, yaw } = line.at(d);
      if (h < 9) continue;
      add(box, mix(stone, palette.bg, 0.25), put([x, 0, y], [7, h, 13], yaw));
      cast(box, x, y, [9, 15], yaw);
    }
  }

  const housing = mix(palette.edge, [0, 0, 0], 0.55);
  const stations = Object.entries(layout.stations) as [Station, [number, number]][];
  for (const [name, [x, y]] of stations) {
    const h = height(layout, [x, y]);
    // A low round platform with an edge in the colour of the line; the track runs over it.
    add(drum, mix(stone, [0, 0, 0], dark ? 0.24 : 0.16), put([x, h, y], [24, 4.4, 24 * FLAT]));
    add(drum, mix(stone, palette.muted, 0.42), put([x, h + 4.4, y], [23, 1, 23 * FLAT]));
    if (h) add(box, mix(stone, palette.bg, 0.25), put([x, 0, y], [18, h, 14]));
    cast(drum, x, y, [25, 25 * FLAT]);
    const [dx, dy] = SIGNALS[name] ?? [-18, -13];
    add(box, palette.edge, put([x + dx, h, y + dy], [3, 24, 3]));
    add(box, housing, put([x + dx, h + 21, y + dy], [16, 18, 6]));
  }

  const site = SITES[layout.name];
  const k = site.size;
  const building = (name: "python" | "database") => {
    const [sx, sy] = layout.stations[name];
    return [sx + site[name][0], sy + site[name][1]] as const;
  };
  {
    const [x, y] = building("python");
    const h = height(layout, layout.stations.python);
    add(box, stone, put([x, h - 5, y], [68 * k, 5, 32 * k]));
    for (const dx of [-26, 26]) add(box, mix(stone, palette.bg, 0.25), put([x + dx * k, 0, y], [7, h, 14]));
    const wall = dark ? mix(palette.text, palette.bg, 0.16) : mix(palette.bg, palette.text, 0.07);
    add(box, wall, put([x, h, y], [54 * k, 22 * k, 20 * k]));
    add(ridge, palette.c, put([x, h + 22 * k, y], [62 * k, 12 * k, 26 * k]));
    for (const [dx, colour, wide, tall] of [[-16, palette.line, 11, 8], [0, palette.line, 9, 15], [16, palette.line, 11, 8]] as const)
      add(box, colour, put([x + dx * k, h + (tall > 10 ? 0 : 8 * k), y + 10 * k], [wide * k, tall * k, 1.4]));
    cast(box, x, y, [66 * k, 32 * k]);
  }
  {
    const [x, y] = building("database");
    const tank = dark ? mix(palette.text, palette.bg, 0.42) : mix(palette.bg, palette.text, 0.16);
    const round = (r: number) => [r * k, 1, r * k * FLAT];
    const disc = (colour: Colour, from: number, tall: number, r: number) =>
      add(drum, colour, put([x, from * k, y], [round(r)[0], tall * k, round(r)[2]]));
    for (let i = 0; i < 3; i++) {
      disc(tank, i * 11, 8.6, 18);
      disc(palette.c, i * 11 + 8.6, 2.4, 18.4);
    }
    disc(mix(tank, palette.text, 0.2), 33, 2, 18);
    cast(drum, x, y, [22 * k, 22 * k * FLAT]);
  }

  /** The wagon in its own frame: its front is at +x. */
  function wagon({ x, y, high, yaw, slope, lean }: Pose): Item[] {
    const frame = put([x, high + RAIL, y], [1.18, 1.18, 1.18], yaw, slope, lean);
    const body = dark ? palette.text : mix(palette.text, palette.bg, 0.08);
    const parts: [Colour, number[], number[], Mesh?][] = [
      [palette.edge, [-17, 0, 0], [13, 4, 14]],
      [palette.edge, [17, 0, 0], [13, 4, 14]],
      [body, [-2, 3, 0], [50, 16, 19]],
      [body, [24.5, 3, 0], [8, 11, 17]],
      [palette.c, [-1, 5.4, 0], [56, 3.2, 19.6]],
      [mix(body, palette.muted, 0.6), [-3, 19, 0], [44, 3, 15]],
      [palette.c, [-3, 22, 0], [36, 0.8, 5]],
      ...[-18, -5, 8].map((dx): [Colour, number[], number[]] => [palette.bg, [dx, 11, 0], [9, 5.4, 19.4]]),
      [palette.bg, [23, 14.2, 0], [1, 4.4, 14]],
    ];
    return parts.map(([colour, at, size, mesh]) => ({ mesh: mesh ?? box, colour, at: within(frame, put(at, size)) }));
  }

  /** The barrier beside the track, down by `drop` from 0 (up) to 1 (across). */
  function barrier({ x, y, high, yaw }: Pose, drop: number): Item[] {
    const frame = put([x, high, y], [1, 1, 1], yaw);
    // The arm turns about its foot, beside the track toward the reader. It lies aslant over the track: straight across
    // it would be seen end on.
    const arm = put([13, 24, 19], [1, 1, 1], -0.62, 0, -(Math.PI / 2) * drop);
    const pieces = Array.from({ length: 6 }, (_, i) => ({
      mesh: box,
      colour: i % 2 ? WHITE : palette.no,
      at: within(frame, within(arm, put([0, 2 + i * 8, 0], [5.5, 8, 5.5]))),
    }));
    return [{ mesh: box, colour: palette.edge, at: within(frame, put([13, 0, 19], [8, 27, 8])) }, ...pieces];
  }

  /** The track in the colour of the line, pale where the request never comes, and the lamps. */
  function state(stations: Station[] | undefined, reached: number, lit: Record<Station, Lamp>): Item[] {
    const gone = stations ? piecesOf(stations) : [];
    const pale = mix(stone, palette.c, 0.28);
    const out: Item[] = [...bands].map(([name, mesh]) => ({
      mesh,
      at: put([0, 0, 0]),
      // What the request never reaches goes pale only when the wagon has said so.
      colour: mix(palette.c, pale, gone.includes(name) ? 0 : reached),
    }));
    for (const [name, [x, y]] of Object.entries(layout.stations) as [Station, [number, number]][]) {
      const colour = lit[name] === "passed" ? palette.ok : lit[name] === "refused" ? palette.no : mix(palette.edge, palette.bg, 0.35);
      const h = height(layout, [x, y]);
      // A signal: its round lens looks at the reader.
      const [dx, dy] = SIGNALS[name] ?? [-18, -13];
      out.push({ mesh: drum, colour, flat: true, at: put([x + dx, h + 30, y + dy + 3], [6.4, 1.2, 6.4], 0, 0, Math.PI / 2) });
    }
    return out;
  }

  /** Where the name of the Python house is written: beside its roof. */
  const sign = () => {
    const [x, y] = building("python");
    return { x: x + 40 * k, y, high: height(layout, layout.stations.python) + 20 * k };
  };
  return { shadows, still, wagon, barrier, state, sign, way: (stations: Station[]) => walk(layout, way(layout, stations)) };
}
