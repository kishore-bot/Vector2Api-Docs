/** Solid shapes as lists of points, and the matrix that puts one where it belongs. */
type P = number[];
const quad = (a: P, b: P, c: P, d: P) => [a, b, c, a, c, d];

/** One unit wide, high and deep; it stands on the ground in the middle. */
export function cube(): P[] {
  const [a, b, c, d] = [[-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5]];
  const [e, f, g, h] = [a, b, c, d].map(([x, , z]) => [x, 1, z]);
  return [...quad(e, h, g, f), ...quad(d, c, g, h), ...quad(b, a, e, f), ...quad(c, b, f, g), ...quad(a, d, h, e)];
}

/** Radius one, one high. */
export function tube(sides = 28): P[] {
  const ring = (i: number, y: number) => [Math.cos((i / sides) * Math.PI * 2), y, Math.sin((i / sides) * Math.PI * 2)];
  return Array.from({ length: sides }, (_, i) => [
    [0, 1, 0], ring(i + 1, 1), ring(i, 1),
    ...quad(ring(i, 0), ring(i, 1), ring(i + 1, 1), ring(i + 1, 0)),
  ]).flat();
}

/** A roof: one wide, high and deep, its ridge along x. */
export function roof(): P[] {
  const [a, b, c, d] = [[-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5]];
  const [left, right] = [[-0.5, 1, 0], [0.5, 1, 0]];
  return [...quad(d, c, right, left), ...quad(b, a, left, right), c, b, right, a, d, left];
}

/** A raised band along a line on the ground: its top and its two sides. `at` gives the height of a point. */
export function band(line: [number, number][], high: (p: [number, number]) => number, width: number, from: number, to: number) {
  const edge = line.map((p, i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [x, z] = [(-(b[1] - a[1]) / long) * (width / 2), ((b[0] - a[0]) / long) * (width / 2)];
    const h = high(p);
    return { top: [[p[0] + x, h + to, p[1] + z], [p[0] - x, h + to, p[1] - z]], foot: [[p[0] + x, h + from, p[1] + z], [p[0] - x, h + from, p[1] - z]] };
  });
  return edge.slice(1).flatMap((now, i) => {
    const was = edge[i];
    return [
      ...quad(was.top[0], now.top[0], now.top[1], was.top[1]),
      ...quad(was.foot[0], now.foot[0], now.top[0], was.top[0]),
      ...quad(now.foot[1], was.foot[1], was.top[1], now.top[1]),
    ];
  });
}

export type Matrix = Float32Array;
/** Stretched by `size`, then tipped sideways (`roll`), raised at its front (`pitch`), turned (`yaw`) and put down. */
export function put([x, y, z]: P, [sx, sy, sz]: P = [1, 1, 1], yaw = 0, pitch = 0, roll = 0): Matrix {
  const [cy, ny, cp, np, cr, nr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  // The columns of turn * tip * roll: where the x, y and z of the shape point.
  const turn = ([a, b, c]: P) => [a * cy - c * ny, b, a * ny + c * cy];
  const X = turn([cp, np, 0]);
  const Y = turn([-np * cr, cp * cr, nr]);
  const Z = turn([np * nr, -cp * nr, cr]);
  return new Float32Array([
    X[0] * sx, X[1] * sx, X[2] * sx, 0,
    Y[0] * sy, Y[1] * sy, Y[2] * sy, 0,
    Z[0] * sz, Z[1] * sz, Z[2] * sz, 0,
    x, y, z, 1,
  ]);
}

/** `child` in the frame of `parent`. */
export function within(parent: Matrix, child: Matrix): Matrix {
  const out = new Float32Array(16);
  for (let column = 0; column < 4; column++)
    for (let row = 0; row < 4; row++)
      for (let k = 0; k < 4; k++) out[column * 4 + row] += parent[k * 4 + row] * child[column * 4 + k];
  return out;
}
