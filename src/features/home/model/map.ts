/** The network of all pages: which line stands in which column of the map. */
import { lineOf } from "../../../core/lines";

export type Stop = { id: string; title: string; group: string };
export type Line = { group: string; line: string; stations: Stop[] };

const COLUMNS = [
  ["Getting started", "Tools"],
  ["Tutorial", "Structure", "Files"],
  ["The book"],
  ["Web", "Data"],
  ["Access & security", "Background", "The Team CodeX"],
  ["Integrations", "AI", "Editor & help"],
];

/** Six columns. A group that has no place yet goes to the last one, so no page is ever missing. */
export function columns(pages: Stop[]): Line[][] {
  const groups = [...new Set(pages.map((p) => p.group))];
  const placed = new Set(COLUMNS.flat());
  return COLUMNS.map((names, i) =>
    [...names, ...(i === COLUMNS.length - 1 ? groups.filter((g) => !placed.has(g)) : [])]
      .map((group) => ({ group, line: lineOf(group), stations: pages.filter((p) => p.group === group && p.id !== "index") }))
      .filter((one) => one.stations.length),
  );
}
