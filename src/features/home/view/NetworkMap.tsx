import type { CSSProperties } from "react";
import { columns, type Line, type Stop } from "../model/map";
import { path, type Point } from "../model/track";

const WIDTH = 1200;
const TOP = 104;

/** Out of the one station at the top the lines run side by side, then each turns to its column. The outermost turns
 *  first, so no line crosses another. */
function Fan({ lines }: { lines: Line[][] }) {
  return (
    <svg className="fan" viewBox={`0 0 ${WIDTH} ${TOP}`} aria-hidden="true">
      {lines.map((column, i) => {
        if (!column.length) return null;
        // The fourth line goes straight down, the others turn beside it.
        const trunk = WIDTH / 2 + 11 + (i - lines.length / 2) * 14;
        const end = (i * WIDTH) / lines.length + 11;
        const turn = 40 + Math.min(i, lines.length - 1 - i) * 18;
        const side = end < trunk ? -1 : 1;
        const points: Point[] = Math.abs(end - trunk) < 1 ? [[trunk, 0], [end, TOP]]
          : [[trunk, 0], [trunk, turn - 14], [trunk + side * 14, turn], [end - side * 14, turn], [end, turn + 14], [end, TOP]];
        return <path key={i} className={"line-" + column[0].line} d={path(points, 10)} data-line={column[0].group} />;
      })}
    </svg>
  );
}

/** All pages: each group a line, each page a station on it. */
export function NetworkMap({ pages }: { pages: Stop[] }) {
  const lines = columns(pages);
  return (
    <div className="map">
      <div className="hub">
        <a href="start.html">Start here</a>
      </div>
      <Fan lines={lines} />
      <div className="columns" style={{ "--columns": lines.length } as CSSProperties}>
        {lines.map((column, i) => (
          <div key={i} className="column">
            {column.map(({ group, line, stations }) => (
              <details key={group} className={"map-line line-" + line} open>
                <summary tabIndex={-1}>
                  <span>{group}</span>
                </summary>
                <ol className="track">
                  {stations.map(({ id, title }) => (
                    <li key={id}>
                      <a href={id + ".html"}>{title}</a>
                    </li>
                  ))}
                </ol>
              </details>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
