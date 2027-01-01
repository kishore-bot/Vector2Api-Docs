/** The time table of one run of the train: where it is when, and when it comes by each station. Pure numbers. */
const FULL = 1500;
const LEAST = 560;

/** How far the train is, from 0 to 1, at this share of its time. To the end of the line it gathers speed and slows
 *  down again; where it is refused it runs in fast and brakes hard. */
export function pace(t: number, refused: boolean) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (refused) {
    // Faster for a quarter of the time, then braking. Both parts meet in place and in speed.
    const turn = 0.25, speed = 1 / (turn / 2 + (1 - turn) / 3);
    return t < turn ? (speed * t * t) / (2 * turn) : 1 - ((speed * (1 - turn)) / 3) * ((1 - t) / (1 - turn)) ** 3;
  }
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
}

/** `stops`: how far each station is along the way, `end`: where the train stands, `full`: the longest way. */
export function journey(stops: number[], end: number, full: number, refused: boolean) {
  const time = Math.round(Math.max(LEAST, (FULL * end) / full));
  const samples = 48;
  const at = Array.from({ length: samples + 1 }, (_, i) => pace(i / samples, refused) * end);
  /** The moment the nose of the train is at a station. */
  const passes = stops.map((stop) => {
    const i = at.findIndex((distance) => distance >= Math.min(stop - 20, end));
    return Math.round((Math.max(0, i) / samples) * time);
  });
  return { time, at, passes };
}
