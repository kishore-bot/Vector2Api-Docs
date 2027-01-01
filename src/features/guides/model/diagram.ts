/** The diagrams of the guides, as written in Mermaid. Only what the guides use is understood: any other line stops the
 *  build, so a diagram can not silently say less than its source. */

export type Node = { id: string; label: string; group?: string };
export type Edge = { from: string; to: string; label?: string; dotted: boolean };
export type Flow = { kind: "flow"; across: boolean; nodes: Node[]; edges: Edge[] };

export type Step =
  | { type: "message"; from: string; to: string; text: string; dashed: boolean }
  | { type: "note"; over: string; text: string }
  | { type: "alt" | "else"; text: string }
  | { type: "end" };
export type Sequence = { kind: "sequence"; actors: { id: string; name: string }[]; steps: Step[] };

const unknown = (line: string) => Error(`A diagram has a line that the site can not draw: ${line}`);
const NODE = /^(\w+)(?:\["([^"]*)"\])?/;
const ARROW = /^\s*(?:--\s*"([^"]*)"\s*-->|(-->)|(-\.->))\s*/;

function flow(head: string, lines: string[]): Flow {
  const nodes = new Map<string, Node>();
  const edges: Edge[] = [];
  let group: string | undefined;
  for (const line of lines) {
    const open = /^subgraph (.+)$/.exec(line);
    if (open) group = open[1];
    else if (line === "end" && group) group = undefined;
    else {
      let rest = line;
      const node = () => {
        const found = NODE.exec(rest);
        if (!found) throw unknown(line);
        const [all, id, label] = found;
        rest = rest.slice(all.length);
        const known = nodes.get(id);
        if (!known) nodes.set(id, { id, label: label ?? id, ...(group && { group }) });
        else if (label !== undefined) known.label = label;
        return id;
      };
      let from = node();
      while (rest) {
        const arrow = ARROW.exec(rest);
        if (!arrow) throw unknown(line);
        rest = rest.slice(arrow[0].length);
        const to = node();
        edges.push({ from, to, ...(arrow[1] !== undefined && { label: arrow[1] }), dotted: !!arrow[3] });
        from = to;
      }
    }
  }
  return { kind: "flow", across: head.endsWith("LR"), nodes: [...nodes.values()], edges };
}

function sequence(lines: string[]): Sequence {
  const actors: Sequence["actors"] = [];
  const steps: Step[] = [];
  const known = (id: string, line: string) => {
    if (!actors.some((a) => a.id === id)) throw unknown(line);
    return id;
  };
  for (const line of lines) {
    let m: RegExpExecArray | null;
    if ((m = /^participant (\w+) as (.+)$/.exec(line))) actors.push({ id: m[1], name: m[2] });
    else if ((m = /^(\w+)(->>|-->>)(\w+): (.+)$/.exec(line)))
      steps.push({ type: "message", from: known(m[1], line), to: known(m[3], line), text: m[4], dashed: m[2] === "-->>" });
    else if ((m = /^Note over (\w+): (.+)$/.exec(line))) steps.push({ type: "note", over: known(m[1], line), text: m[2] });
    else if ((m = /^(alt|else) (.+)$/.exec(line))) steps.push({ type: m[1] as "alt" | "else", text: m[2] });
    else if (line === "end") steps.push({ type: "end" });
    else throw unknown(line);
  }
  return { kind: "sequence", actors, steps };
}

export function parse(source: string): Flow | Sequence {
  const [head, ...lines] = source.split("\n").map((line) => line.trim()).filter(Boolean);
  if (/^flowchart (TB|LR)$/.test(head)) return flow(head, lines);
  if (head === "sequenceDiagram") return sequence(lines);
  throw unknown(head);
}
