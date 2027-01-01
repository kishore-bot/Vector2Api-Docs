/** Where the stations and lines of a flowchart stand. One line goes down through the stations in the order of the
 *  source; a step from one station to the next is on it, every other step has a track of its own at its side. */
import type { Edge, Flow, Node } from "../model/diagram";

export type Side = { edge: Edge; lane: number; low: number; high: number; from: number; to: number; gap: number };
export type Part = { group?: string; nodes: Node[]; spine: (Edge | undefined)[]; side: Side[]; lanes: number };

function part(nodes: Node[], edges: Edge[], group?: string): Part {
  const at = new Map(nodes.map((n, i) => [n.id, i]));
  const spine: (Edge | undefined)[] = nodes.slice(1).map((n, i) => edges.find((e) => e.from === nodes[i].id && e.to === n.id));
  const rest = edges.filter((e) => !spine.includes(e));
  const side: Side[] = [];
  // The labels of each gap between two stations: a side track puts its label where there are few.
  const used = spine.map((e) => (e?.label ? 1 : 0));
  for (const edge of rest) {
    const from = at.get(edge.from)!,
      to = at.get(edge.to)!;
    const low = Math.min(from, to),
      high = Math.max(from, to);
    let lane = 0;
    while (side.some((s) => s.lane === lane && s.low <= high && s.high >= low)) lane++;
    let gap = low;
    for (let i = low + 1; i < high; i++) if (used[i] < used[gap]) gap = i;
    used[gap]++;
    side.push({ edge, lane, low, high, from, to, gap });
  }
  return { group, nodes, spine, side, lanes: Math.max(0, ...side.map((s) => s.lane + 1)) };
}

/** A flowchart with groups is drawn group by group. */
export function lay(flow: Flow): Part[] {
  const groups = [...new Set(flow.nodes.map((n) => n.group))];
  const group = new Map(flow.nodes.map((n) => [n.id, n.group]));
  if (flow.edges.some((e) => group.get(e.from) !== group.get(e.to))) throw Error("A diagram has a line from one group to another: the site can not draw it");
  return groups.map((name) =>
    part(
      flow.nodes.filter((n) => n.group === name),
      flow.edges.filter((e) => group.get(e.from) === name),
      name,
    ),
  );
}
