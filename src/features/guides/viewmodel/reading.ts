/** The section that is read now: the last heading above this line. */
export function activeSection(tops: (number | undefined)[], line = 130) {
  return tops.findLastIndex((top) => (top ?? Infinity) < line);
}
/** How much of the page is read, from 0 to 1. */
export function progress(scrolled: number, page: number, screen: number) {
  return Math.min(1, scrolled / Math.max(1, page - screen));
}
