import { flow, type Quickstart } from "../model/home";

/** One request on its way through the engine, in a pane of glass. Complete without any script. */
export function Display({ start }: { start: Quickstart }) {
  const last = flow.length - 1;
  return (
    <div className="display glass">
      <ol className="flow" aria-label="The way of the request">
        {flow.map(({ name }, i) => (
          <li key={name}>
            <button type="button" data-step={i} aria-current={i === last ? "step" : undefined}>
              {name}
            </button>
          </li>
        ))}
      </ol>
      <div className="wire">
        <p className="asked" data-part={0}>
          <b>{start.method}</b> {start.path}
        </p>
        <dl>
          {flow.map(({ name, finds }, i) =>
            finds ? (
              <div key={name} data-part={i}>
                <dt>{name}</dt>
                <dd>{finds}</dd>
              </div>
            ) : null,
          )}
        </dl>
        <p className="answered" data-part={last}>
          <b>{start.status}</b>
          <code>{start.body}</code>
        </p>
      </div>
      <div className="told" aria-live="polite">
        {flow.map(({ name, text }, i) => (
          <p key={name} data-text={i} hidden={i !== last}>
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
