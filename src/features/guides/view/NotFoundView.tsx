import type { CSSProperties } from "react";

/** What an address without a page shows. */
export function NotFoundView() {
  return (
    <div className="lost">
      <div className="end" aria-hidden="true">
        {[4, 24, 44].map((at) => (
          <i key={at} style={{ "--at": at } as CSSProperties} />
        ))}
        <b />
      </div>
      <h1>No page at this address</h1>
      <p>The link may be old, or a letter of it is wrong. Search the docs with Ctrl+K, or start from one of these.</p>
      <p className="ways">
        <a className="primary-button" href="index.html">
          Start page
        </a>
        <a className="second-button" href="start.html">
          Quickstart
        </a>
        <a className="second-button" href="book.html">
          The book
        </a>
      </p>
    </div>
  );
}
