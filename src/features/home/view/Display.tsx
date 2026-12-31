import { flow, type Quickstart } from "../model/home";
import { screen } from "../model/matrix";

/** The request on a screen of dots. Complete without any script. */
export function Display({ start }: { start: Quickstart }) {
  const { parts, status, width, height } = screen(start);
  const told = `${start.method} ${start.path} answers ${start.status} with ${start.body}`;
  return (
    <div className="display">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={told}>
        <pattern id="raster" width="1" height="1" patternUnits="userSpaceOnUse">
          <circle cx=".5" cy=".5" r=".22" />
        </pattern>
        <rect width={width} height={height} fill="url(#raster)" />
        {parts.map((dots, i) => (
          <path key={i} data-part={i} d={dots} />
        ))}
        <path className="status" data-part={parts.length - 1} d={status} />
      </svg>
      <ol className="flow" aria-label="The way of the request">
        {flow.map(({ name }, i) => (
          <li key={name}>
            <button type="button" data-step={i} aria-current={i === flow.length - 1 ? "step" : undefined}>
              {name}
            </button>
          </li>
        ))}
      </ol>
      <div className="told" aria-live="polite">
        {flow.map(({ name, text }, i) => (
          <p key={name} data-text={i} hidden={i !== flow.length - 1}>
            {text}
          </p>
        ))}
      </div>
      <div className="controls">
        <button type="button" className="primary-button" data-play="send">
          Send request
        </button>
        <button type="button" data-play="back">
          Back
        </button>
        <button type="button" data-play="next">
          Next step
        </button>
      </div>
    </div>
  );
}
