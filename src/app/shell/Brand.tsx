import { mark } from "../../core/brand";

export function Brand() {
  return (
    <a className="brand" href="index.html">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={mark.right} strokeWidth={mark.width} />
        <path d={mark.left} strokeWidth={mark.width} />
      </svg>
      Vector2API <small>2.0</small>
    </a>
  );
}
