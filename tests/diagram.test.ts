// The diagrams of the guides: every line of the source is understood, and what is drawn says the same.
import { expect, test } from "bun:test";
import { files, read } from "../src/features/guides/model/content";
import { parse } from "../src/features/guides/model/diagram";
import { lay } from "../src/features/guides/viewmodel/diagram";
import { diagram } from "../src/features/guides/view/diagram";

const sources = (
  await Promise.all(
    (await files()).filter((f) => f.endsWith(".md")).map(async (file) =>
      [...(await read(file.replace(/\.md$/, ""))).replaceAll("\r\n", "\n").matchAll(/^```mermaid\n([\s\S]*?)^```/gm)].map((m) => m[1]),
    ),
  )
).flat();

test("a flowchart: nodes, labels, dotted and plain lines, chains and groups", () => {
  const flow = parse(`flowchart LR
  subgraph one
    a["A: first"] -- "says" --> b["B"]
  end
  a --> c -.-> b`);
  expect(flow).toEqual({
    kind: "flow",
    across: true,
    nodes: [
      { id: "a", label: "A: first", group: "one" },
      { id: "b", label: "B", group: "one" },
      { id: "c", label: "c" },
    ],
    edges: [
      { from: "a", to: "b", label: "says", dotted: false },
      { from: "a", to: "c", dotted: false },
      { from: "c", to: "b", dotted: true },
    ],
  });
});

test("a sequence: calls, answers, a note, two ways", () => {
  const got = parse(`sequenceDiagram
  participant C as Client
  participant M as db (Rust)
  Note over M: waits
  alt fast
    C->>M: ask
  else slow
    M-->>C: answer
  end
  M->>M: think`);
  expect(got).toEqual({
    kind: "sequence",
    actors: [
      { id: "C", name: "Client" },
      { id: "M", name: "db (Rust)" },
    ],
    steps: [
      { type: "note", over: "M", text: "waits" },
      { type: "alt", text: "fast" },
      { type: "message", from: "C", to: "M", text: "ask", dashed: false },
      { type: "else", text: "slow" },
      { type: "message", from: "M", to: "C", text: "answer", dashed: true },
      { type: "end" },
      { type: "message", from: "M", to: "M", text: "think", dashed: false },
    ],
  });
});

test("a line that is not understood stops the build", () => {
  expect(() => parse("flowchart LR\n  a ==> b")).toThrow("a ==> b");
  expect(() => parse("sequenceDiagram\n  loop forever")).toThrow("loop forever");
  expect(() => parse("pie\n")).toThrow("pie");
});

test("every line between two stations is drawn once, and two lines of one lane do not meet", () => {
  for (const source of sources) {
    const got = parse(source);
    if (got.kind !== "flow") continue;
    const parts = lay(got);
    const drawn = parts.flatMap((part) => [...part.spine.filter((e) => e !== undefined), ...part.side.map((s) => s.edge)]);
    expect(drawn.length).toBe(got.edges.length);
    expect(new Set(drawn).size).toBe(got.edges.length);
    for (const part of parts)
      for (const a of part.side)
        for (const b of part.side)
          if (a !== b && a.lane === b.lane) expect(Math.max(a.low, b.low)).toBeGreaterThan(Math.min(a.high, b.high));
  }
});

test("the guides have their diagrams, and each names both ends of every line", () => {
  expect(sources.length).toBe(8);
  for (const source of sources) {
    const got = parse(source);
    const html = diagram(source);
    expect(html).not.toContain("<script");
    const name = (id: string) =>
      got.kind === "flow" ? got.nodes.find((n) => n.id === id)!.label : got.actors.find((a) => a.id === id)!.name;
    const text = html.replace(/<[^>]*>/g, "").replaceAll("&quot;", '"').replaceAll("&#x27;", "'").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
    if (got.kind === "flow") for (const e of got.edges) expect(text).toContain(`${name(e.from)} to ${name(e.to)}`);
    else for (const s of got.steps) if (s.type === "message") expect(text).toContain(`${name(s.from)} to ${name(s.to)}`);
  }
});

test("the label of a side step is tied to its own track", () => {
  let checked = 0;
  for (const source of sources.filter((s) => s.startsWith("flowchart"))) {
    const html = diagram(source);
    const tracks = [...html.matchAll(/<i data-edge="([^"]+)" class="side[^"]*" style="grid-column:(\d+) \/ (\d+)/g)];
    for (const [, edge, from, to] of tracks) {
      // How many tracks lie between this one and the main line.
      const back = Number(to) - 2 - Number(from);
      const ties = [...html.matchAll(new RegExp(`<i class="(?:leader|way|way up)" data-edge="${edge}" style="--back:(\\d+)`, "g"))];
      checked += ties.length;
      expect([edge, ties.map((t) => Number(t[1]))]).toEqual([edge, ties.map(() => back)]);
    }
  }
  expect(checked).toBeGreaterThan(0);
});
