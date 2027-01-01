import type { CSSProperties } from "react";
import type { Answered } from "../model/probes";
import { halt, path, piecesOf, tall, wide, way, type Layout, type Piece, type Station } from "../model/track";

const NAMES: Record<Station, string> = {
  route: "Route", caller: "Caller", rights: "Rights", limits: "Limits", types: "Types",
  python: "Your Python", database: "Database", answer: "Answer",
};

const share = (value: number, of: number) => `${+((100 * value) / of).toFixed(3)}%`;
const at = ([x, y]: [number, number], layout: Layout) => ({ left: share(x, layout.width), top: share(y, layout.height) });

/** One drawing of the line, as it stands after `shown` came by. The script moves the train and the marks. */
function Drawing({ layout, probes, shown }: { layout: Layout; probes: Answered[]; shown: Answered }) {
  const gone = piecesOf(shown.stations);
  const refused = shown.status >= 400;
  const end = halt(layout, shown.stations);
  const ways = Object.fromEntries(
    probes.map((p) => {
      const stop = halt(layout, p.stations);
      const points = [...way(layout, p.stations).slice(0, -1), stop.at];
      return [p.id, { d: path(points), stations: p.stations.map((s) => layout.stations[s]) }];
    }),
  );
  return (
    <div
      className={"stage " + layout.name}
      style={{ aspectRatio: `${layout.width} / ${layout.height}`, "--units": layout.width } as CSSProperties}
      data-ways={JSON.stringify(ways)}
      aria-hidden="true"
    >
      <svg viewBox={`0 0 ${layout.width} ${layout.height}`}>
        {(Object.keys(layout.pieces) as Piece[]).map((piece) => (
          <g key={piece} data-piece={piece} className={gone.includes(piece) ? "" : "off"}>
            <path className="rim" d={path(layout.pieces[piece])} />
            <path d={path(layout.pieces[piece])} />
          </g>
        ))}
      </svg>
      {(Object.keys(layout.stations) as Station[]).map((station) => {
        const passed = shown.stations.includes(station);
        const stop = refused && station === shown.stations.at(-1);
        return (
          <div
            key={station}
            className={"station" + (stop ? " refused" : passed ? " passed" : " unreached")}
            data-station={station}
            style={at(layout.stations[station], layout)}
          >
            <i className="ring" />
            <i className="far" />
            <i className="ok" />
            <i className="no" />
            <b>{NAMES[station]}</b>
            <em>{shown.status}</em>
          </div>
        );
      })}
      <div className="train" style={{ ...at(end.at, layout), "--turn": `${end.angle}deg` } as CSSProperties}>
        <span />
      </div>
    </div>
  );
}

/** What was sent and what came back. */
function Result({ probe, hidden }: { probe: Answered; hidden: boolean }) {
  return (
    <div className={"result" + (probe.status >= 400 ? " refused" : "")} data-result={probe.id} hidden={hidden}>
      <div className="sent">
        <p className="line">
          <b>{probe.method}</b> {probe.path}
        </p>
        <p className="token">{probe.token ? <>Authorization: Bearer {probe.token}</> : "No token is sent"}</p>
        <p className="told">{probe.told}</p>
        <p className="source">
          A recorded answer from the notes app of <a href={probe.from + ".html"}>chapter {probe.chapter}</a> of the book.
        </p>
      </div>
      <div className="got">
        <p className="status">{probe.status}</p>
        <pre tabIndex={0}>{probe.body}</pre>
      </div>
    </div>
  );
}

export function LiveLine({ probes }: { probes: Answered[] }) {
  const [first] = probes;
  return (
    <section className="live" aria-label="Send a request through the engine">
      <Drawing layout={wide} probes={probes} shown={first} />
      <Drawing layout={tall} probes={probes} shown={first} />
      <div className="sends" role="group" aria-label="Send a request">
        {probes.map((p, i) => (
          <button
            key={p.id}
            type="button"
            data-send={p.id}
            data-status={p.status}
            data-stations={p.stations.join(" ")}
            data-pieces={piecesOf(p.stations).join(" ")}
            aria-pressed={i === 0}
          >
            <i aria-hidden="true" />
            {p.label}
          </button>
        ))}
      </div>
      <div className="results">
        {probes.map((p, i) => (
          <Result key={p.id} probe={p} hidden={i !== 0} />
        ))}
      </div>
      <p className="unseen" role="status" data-said="" />
    </section>
  );
}
