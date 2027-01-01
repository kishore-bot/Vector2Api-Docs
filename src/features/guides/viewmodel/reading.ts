/** The section that is read now: the last heading above this line. */
export function activeSection(tops: (number | undefined)[], line = 130) {
  return tops.findLastIndex((top) => (top ?? Infinity) < line);
}

