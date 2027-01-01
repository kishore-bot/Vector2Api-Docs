/** A diagram drawn in the style of the map: stations and lines. All words are text of the page; only the lines are
 *  boxes with borders. Made by the build, so the reader's browser runs nothing and nothing moves into place. */
import type { CSSProperties } from "react";
import { renderToStaticMarkup as html } from "react-dom/server";
import { parse, type Edge, type Flow, type Sequence, type Step } from "../model/diagram";
import { lay, type Part, type Side } from "../viewmodel/diagram";
import { code } from "./code";

/** Said to a screen reader; the eye sees the line instead. */
const Ends = ({ from, to }: { from: string; to: string }) => (
  <span className="unseen">{`${from} to ${to}: `}</span>
);

function Track({ part }: { part: Part }) {
  const { nodes, spine, side, lanes } = part;
  const name = (id: string) => nodes.find((n) => n.id === id)!.label;
  const said = (edge: Edge) => (
    <>
      <Ends from={name(edge.from)} to={name(edge.to)} />
      {edge.label}
    </>
  );
  // The rows of the grid: a station, then the labels of the steps that pass below it.
  const rows: number[] = [];
  const below: { edge: Edge; side?: Side }[][] = nodes.map(() => []);
  spine.forEach((edge, i) => edge && below[i].push({ edge }));
  for (const s of side) below[s.gap].push({ edge: s.edge, side: s });
  let row = 1;
  for (let i = 0; i < nodes.length; i++) {
    rows.push(row);
    row += 1 + Math.max(below[i].length, i < nodes.length - 1 ? 1 : 0);
  }
  const main = lanes + 1;
  // Where a side track leaves its station: tracks of one station lie one under the other.
  const offset = (station: number, s: Side) => side.filter((o) => o.from === station || o.to === station).indexOf(s);
  return (
    <div className="map" style={{ gridTemplateColumns: "20px ".repeat(lanes) + "28px minmax(0, 1fr)" }}>
      {spine.map(
        (edge, i) =>
          edge && (
            <i
              key={"s" + i}
              className={edge.dotted ? "spine dotted" : "spine"}
              style={{ gridColumn: main, gridRow: `${rows[i]} / ${rows[i + 1]}` }}
              aria-hidden="true"
            />
          ),
      )}
      {side.map((s, k) => (
        <i
          key={"t" + k}
          data-edge={s.edge.from + ">" + s.edge.to}
          className={["side", s.edge.dotted && "dotted", s.to < s.from && "up"].filter(Boolean).join(" ")}
          style={
            {
              gridColumn: `${lanes - s.lane} / ${main + 1}`,
              gridRow: `${rows[s.low]} / ${rows[s.high]}`,
              "--top": offset(s.low, s),
              "--bottom": offset(s.high, s),
            } as CSSProperties
          }
          aria-hidden="true"
        />
      ))}
      {nodes.map((node, i) => (
        <div key={node.id} className="station" style={{ gridColumn: `${main} / -1`, gridRow: rows[i] }}>
          {node.label}
        </div>
      ))}
      {below.map((list, i) =>
        list.map(({ edge, side: s }, k) => (
          <div key={i + "-" + k} className={edge.label ? "step" : "step mute"} style={{ gridColumn: main + 1, gridRow: rows[i] + 1 + k }}>
            {s && edge.label ? <i className="leader" data-edge={edge.from + ">" + edge.to} style={{ "--back": s.lane } as CSSProperties} aria-hidden="true" /> : null}
            {s && edge.label && <i className={s.to < s.from ? "way up" : "way"} data-edge={edge.from + ">" + edge.to} style={{ "--back": s.lane } as CSSProperties} aria-hidden="true" />}
            {said(edge)}
          </div>
        )),
      )}
    </div>
  );
}

function FlowView({ flow }: { flow: Flow }) {
  const parts = lay(flow);
  // A plain row of stations without words on the way may lie flat where there is room.
  const flat = flow.across && parts.length === 1 && !parts[0].side.length && parts[0].spine.every((e) => e && !e.label && !e.dotted);
  if (flat) {
    const name = (id: string) => flow.nodes.find((n) => n.id === id)!.label;
    return (
      <ol className="across">
        {parts[0].nodes.map((node, i) => (
          <li key={node.id}>
            {i > 0 && <i aria-hidden="true" />}
            {i > 0 && <Ends from={name(parts[0].nodes[i - 1].id)} to={node.label} />}
            {node.label}
          </li>
        ))}
      </ol>
    );
  }
  return (
    <div className={parts.length > 1 ? "groups" : undefined}>
      {parts.map((part) =>
        part.group ? (
          <div key={part.group} className="group">
            <strong>{part.group}</strong>
            <Track part={part} />
          </div>
        ) : (
          <Track key="" part={part} />
        ),
      )}
    </div>
  );
}

function SequenceView({ sequence }: { sequence: Sequence }) {
  const { actors, steps } = sequence;
  const column = (id: string) => actors.findIndex((a) => a.id === id);
  const name = (id: string) => actors[column(id)].name;
  const items: React.ReactNode[] = [];
  // A choice between two ways has a frame from its first row to its last.
  const frames: number[] = [];
  let row = 2;
  steps.forEach((step: Step, k) => {
    if (step.type === "message") {
      const a = column(step.from),
        b = column(step.to);
      const self = a === b;
      items.push(
        <div key={k} className="says" style={{ gridColumn: "1 / -1", gridRow: row++, "--at": (a + b + 1) / 2 / actors.length } as CSSProperties}>
          <Ends from={name(step.from)} to={name(step.to)} />
          <span>{step.text}</span>
        </div>,
        <i
          key={k + "a"}
          className={["arrow", step.dashed && "dotted", self ? "self" : b < a && "back"].filter(Boolean).join(" ")}
          style={
            { gridColumn: `${Math.min(a, b) + 1} / ${Math.max(a, b) + 2}`, gridRow: row++, "--span": Math.abs(a - b) + 1 } as CSSProperties
          }
          aria-hidden="true"
        />,
      );
    } else if (step.type === "note") {
      const at = column(step.over);
      items.push(
        <div key={k} className="note" style={{ gridColumn: "1 / -1", gridRow: row++, "--at": (at + 0.5) / actors.length } as CSSProperties}>
          <span className="unseen">{`Note at ${name(step.over)}: `}</span>
          <span>{step.text}</span>
        </div>,
      );
    } else if (step.type === "end") {
      items.push(<i key={k} className="frame" style={{ gridColumn: "1 / -1", gridRow: `${frames.pop()} / ${row}` }} aria-hidden="true" />);
    } else {
      if (step.type === "alt") frames.push(row);
      items.push(
        <div key={k} className={"choice " + step.type} style={{ gridColumn: "1 / -1", gridRow: row++ }}>
          <b>{step.type === "alt" ? "Either" : "or"}</b> {step.text}
        </div>,
      );
    }
  });
  return (
    <div className="sequence" style={{ "--actors": actors.length } as CSSProperties}>
      {actors.map((actor, i) => (
        <div key={actor.id} className="actor" style={{ gridColumn: i + 1, gridRow: 1 }}>
          {actor.name}
        </div>
      ))}
      {actors.map((actor, i) => (
        <i key={actor.id} className="life" style={{ gridColumn: i + 1, gridRow: `2 / ${row}` }} aria-hidden="true" />
      ))}
      {items}
    </div>
  );
}

export function diagram(source: string) {
  const got = parse(source);
  return html(<figure className="diagram">{got.kind === "flow" ? <FlowView flow={got} /> : <SequenceView sequence={got} />}</figure>);
}

/** A code block, or a diagram. */
export function block(text: string, lang?: string) {
  return lang === "mermaid" ? diagram(text) : code(text, lang);
}
