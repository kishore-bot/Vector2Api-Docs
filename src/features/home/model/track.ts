/** Where the stations of the live line stand and how the line runs: once for a wide page, once for a phone. Bends are
 *  45 degrees, so a drawing is only ever scaled as a whole. */
export type Station = "route" | "caller" | "rights" | "limits" | "types" | "python" | "database" | "answer";
export type Point = [number, number];
/** A piece of the line, from one station or switch to the next. */
export type Piece = "caller" | "rights" | "limits" | "types" | "switch" | "python" | "database" | "from-python" | "from-database";

export type Layout = {
  name: "wide" | "tall";
  width: number;
  height: number;
  stations: Record<Station, Point>;
  pieces: Record<Piece, Point[]>;
};

/* A branch starts a little after the switch on the line itself, so its first bend is round too. */
export const wide: Layout = {
  name: "wide",
  width: 1200,
  height: 236,
  stations: {
    route: [40, 164], caller: [212, 164], rights: [384, 164], limits: [556, 164], types: [728, 164],
    python: [952, 60], database: [952, 164], answer: [1166, 164],
  },
  pieces: {
    caller: [[40, 164], [212, 164]],
    rights: [[212, 164], [384, 164]],
    limits: [[384, 164], [556, 164]],
    types: [[556, 164], [728, 164]],
    switch: [[728, 164], [750, 164]],
    python: [[750, 164], [776, 164], [880, 60], [952, 60]],
    database: [[750, 164], [952, 164]],
    "from-python": [[952, 60], [996, 60], [1100, 164], [1166, 164]],
    "from-database": [[952, 164], [1166, 164]],
  },
};

export const tall: Layout = {
  name: "tall",
  width: 340,
  height: 566,
  stations: {
    route: [36, 26], caller: [36, 86], rights: [36, 146], limits: [36, 206], types: [36, 266],
    python: [188, 448], database: [36, 448], answer: [36, 540],
  },
  pieces: {
    caller: [[36, 26], [36, 86]],
    rights: [[36, 86], [36, 146]],
    limits: [[36, 146], [36, 206]],
    types: [[36, 206], [36, 266]],
    switch: [[36, 266], [36, 282]],
    python: [[36, 282], [36, 296], [188, 448]],
    database: [[36, 282], [36, 448]],
    "from-python": [[188, 448], [188, 456], [104, 540], [36, 540]],
    "from-database": [[36, 448], [36, 540]],
  },
};

/** The pieces that a request goes over, in order. */
export function piecesOf(stations: Station[]): Piece[] {
  const branch = stations.includes("python") ? "from-python" : "from-database";
  return stations.slice(1).flatMap((station): Piece[] => {
    if (station === "python") return ["switch", "python"];
    if (station === "database") return ["switch", "database"];
    if (station === "answer") return [branch];
    return [station as Piece];
  });
}

const round = (n: number) => +n.toFixed(1);

/** An SVG path along the points, its corners rounded. */
export function path(points: Point[], radius = 22) {
  const toward = ([x, y]: Point, [tx, ty]: Point): Point => {
    const long = Math.hypot(tx - x, ty - y) || 1;
    const share = Math.min(radius, long / 2) / long;
    return [x + (tx - x) * share, y + (ty - y) * share];
  };
  const p = ([x, y]: Point) => `${round(x)} ${round(y)}`;
  let d = `M${p(points[0])}`;
  for (let i = 1; i < points.length - 1; i++)
    d += `L${p(toward(points[i], points[i - 1]))}Q${p(points[i])} ${p(toward(points[i], points[i + 1]))}`;
  return d + `L${p(points.at(-1)!)}`;
}

/** The whole way of a request as one line, without a point twice. */
export function way(layout: Layout, stations: Station[]): Point[] {
  const points: Point[] = [];
  for (const name of piecesOf(stations))
    for (const point of layout.pieces[name]) {
      const last = points.at(-1);
      if (!last || last[0] !== point[0] || last[1] !== point[1]) points.push(point);
    }
  return points;
}

/** Where the train comes to stand: before the last station, turned along the line. At a station that refuses it stays
 *  clear of the sign. */
export function halt(layout: Layout, stations: Station[]) {
  const short = layout.name === "tall" ? 38 : stations.at(-1) === "answer" ? 40 : 54;
  const points = way(layout, stations);
  const [[ax, ay], [bx, by]] = [points.at(-2)!, points.at(-1)!];
  const long = Math.hypot(bx - ax, by - ay);
  const angle = Math.round((Math.atan2(by - ay, bx - ax) * 180) / Math.PI);
  return { at: [round(bx - ((bx - ax) / long) * short), round(by - ((by - ay) / long) * short)] as Point, angle };
}
