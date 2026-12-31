/** How a pane of glass with a rounded edge bends what lies behind it. Only numbers: the page
 *  is not touched here. */

export type Pane = { width: number; height: number; radius: number; edge: number; depth: number };

const GLASS = 1.5;

/** How far light moves inwards, in pixels, `t` of the way from the rim (0) to the flat (1).
 *  The edge has the form of a squircle, and the law of Snell does the rest. */
export function bend(t: number, { edge, depth }: Pick<Pane, "edge" | "depth">): number {
  if (t <= 0 || t >= 1) return 0;
  const left = 1 - t;
  const height = (1 - left ** 4) ** 0.25;
  const slope = (left ** 3 / height ** 3) * (depth / edge);
  const falls = Math.atan(slope);
  const inside = Math.asin(Math.sin(falls) / GLASS);
  return Math.tan(falls - inside) * depth * height;
}

/** The map for `feDisplacementMap`: red is the way to the side, green up and down, 128 is no
 *  way at all. `most` is the largest way in pixels; `step` makes the map coarser. */
export function map(pane: Pane, step = 1) {
  const { width, height, edge } = pane;
  const radius = Math.min(pane.radius, width / 2, height / 2);
  const ways = Array.from({ length: 129 }, (_, i) => bend(i / 128, pane));
  const most = Math.max(...ways);
  const columns = Math.ceil(width / step),
    rows = Math.ceil(height / step);
  const pixels = new Uint8ClampedArray(columns * rows * 4);
  for (let row = 0; row < rows; row++)
    for (let column = 0; column < columns; column++) {
      const x = (column + 0.5) * step - width / 2,
        y = (row + 0.5) * step - height / 2;
      // The distance to the rim of a rounded box, and the direction away from it.
      const over = [Math.abs(x) - width / 2 + radius, Math.abs(y) - height / 2 + radius];
      const corner = Math.hypot(Math.max(over[0], 0), Math.max(over[1], 0));
      const depth = radius - corner - Math.min(Math.max(over[0], over[1]), 0);
      let nx = 0,
        ny = 0;
      if (corner > 0) [nx, ny] = [Math.max(over[0], 0) / corner, Math.max(over[1], 0) / corner];
      else if (over[0] > over[1]) nx = 1;
      else ny = 1;
      const way = depth <= 0 || depth >= edge ? 0 : ways[Math.round((depth / edge) * 128)] / most;
      const at = (row * columns + column) * 4;
      pixels[at] = 128 - 127 * way * nx * Math.sign(x);
      pixels[at + 1] = 128 - 127 * way * ny * Math.sign(y);
      pixels[at + 2] = 128;
      pixels[at + 3] = 255;
    }
  return { pixels, columns, rows, most };
}
