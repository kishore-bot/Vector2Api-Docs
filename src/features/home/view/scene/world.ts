/** What stands on the ground: the track, the platforms with their lamps, the two buildings, the wagon and the barrier. */
import { ARM, ARM_POST, ARM_TAIL, height, rounded, SIZE, walk, type Lamp, type Pose } from "../../model/scene";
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

  /** The wagon in its own frame: its front is at +x. It is seen from above, so its roof says what it is: a pale roof
   *  with dark hatches, a windscreen across the front, lamps, and wheels that stand out at both sides. */
  function wagon({ x, y, high, yaw, slope, lean }: Pose): Item[] {
    const k = SIZE[layout.name];
    const frame = put([x, high + RAIL, y], [k, k, k], yaw, slope, lean);
    const body = dark ? palette.text : mix(palette.text, palette.bg, 0.08);
    const roofed = mix(body, palette.muted, 0.35);
    const glass = dark ? palette.bg : mix(palette.text, [0, 0, 0], 0.3);
    const parts: [Colour, number[], number[]][] = [
      ...[-18, 14].map((dx): [Colour, number[], number[]] => [palette.edge, [dx, 0, 0], [12, 4, 27]]),
      [body, [-3, 3, 0], [48, 15, 19]],
      // The nose is narrower in two steps, so that the front is not the back.
      [body, [23, 3, 0], [6, 13, 16]],
      [body, [27, 3, 0], [4, 9, 11]],
      [palette.c, [-3, 5.4, 0], [48.6, 3.4, 19.6]],
      [roofed, [-4, 18, 0], [44, 2.4, 15]],
      ...[-18, -5, 8].map((dx): [Colour, number[], number[]] => [glass, [dx, 20.4, 0], [9, 0.8, 9]]),
      [glass, [21, 11.5, 0], [4.4, 7, 16.4]],
      [palette.c, [27, 12, -3.4], [3, 2, 3]],
      [palette.c, [27, 12, 3.4], [3, 2, 3]],
      ...[-18, -5, 8].map((dx): [Colour, number[], number[]] => [glass, [dx, 10.5, 0], [9, 5.4, 19.4]]),
    ];
    return parts.map(([colour, at, size]) => ({ mesh: box, colour, at: within(frame, put(at, size)) }));
  }

  /** The barrier beside the track, down by `drop` from 0 (up) to 1 (across): red and white, thick, and long enough to
   *  close the whole track. */
  function barrier({ x, y, high, yaw }: Pose, drop: number): Item[] {
    const frame = put([x, high, y], [1, 1, 1], yaw);
    const { yaw: slant, count, long, thick } = ARM[layout.name];
    // Low, so that down it is seen to close the way, and not to stand up.
    const arm = put([0, 22, ARM_POST], [1, 1, 1], slant, 0, -(Math.PI / 2) * drop);
    // Across the track a second post takes the end of the arm: two posts and a bar between them are shut.
    const reach = (count - 1) * long - ARM_TAIL;
    const pieces = Array.from({ length: count }, (_, i) => ({
      mesh: box,
      colour: i % 2 ? WHITE : palette.no,
      at: within(frame, within(arm, put([0, i * long - ARM_TAIL, 0], [thick, long, thick]))),
    }));
    return [
      { mesh: box, colour: dark ? palette.edge : palette.muted, at: within(frame, put([0, 0, ARM_POST], [15, 30, 15])) },
      { mesh: box, colour: dark ? palette.edge : palette.muted, at: within(frame, put([reach * Math.sin(slant), 0, ARM_POST - reach * Math.cos(slant)], [9, 16, 9])) },
      // The lamp on the post.
      { mesh: box, colour: palette.no, at: within(frame, put([0, 30, ARM_POST], [11, 9, 11])) },
      ...pieces,
    ];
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
