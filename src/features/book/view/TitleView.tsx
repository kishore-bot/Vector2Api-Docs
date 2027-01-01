import { goOn, parts, type Planned } from "../model/parts";

const NOTHING: Planned[] = [];

/** The book as a thing: cover, back, the block of its pages. It is a link to its first chapter. */
function Tome({ first }: { first: string }) {
  return (
    <a className="tome" href={first} aria-label="Open the book">
      <span className="body" aria-hidden="true">
        <i className="back" />
        <i className="fore" />
        <i className="head-edge" />
        <i className="foot-edge" />
        <span className="leaf under">
          <b>Introduction</b>
        </span>
        <span className="leaf turning">
          <b>Typed Python. Rust engine.</b>
        </span>
        <span className="cover">
          <span className="face">
            <strong>
              Vector2API
              <br />
              The book
            </strong>
            <svg viewBox="0 0 200 90">
              <path d="M10 66H72L108 30H190" />
              <circle cx="10" cy="66" r="7" />
              <circle cx="72" cy="66" r="7" />
              <circle cx="108" cy="30" r="7" />
              <circle cx="150" cy="30" r="7" />
              <circle cx="190" cy="30" r="7" />
            </svg>
          </span>
          <span className="inside" />
        </span>
      </span>
    </a>
  );
}

/** The title page: the book, and everything in it. */
export function TitleView({ chapters = NOTHING, intro }: { chapters?: Planned[]; intro: string }) {
  const ready = chapters.filter((one) => one.ready);
  const first = `book-${ready[0]?.page}.html`;
  return (
    <div className="title">
      <section className="front">
        <Tome first={first} />
        <div>
          <h1>The book</h1>
          <p>{intro}</p>
          <p className="links">
            <a className="primary-button" href={first}>
              Start reading
            </a>
            <a className="second-button resume" data-resume="" href={first}>
              Go on reading
            </a>
          </p>
          <p className="onepage">
            <a href="book-print.html">The whole book on one page, for paper and PDF</a>
          </p>
        </div>
      </section>
      <div className="parts" id="chapters">
        {parts(chapters).map((part) => (
          <section key={part.name} className="part" id={part.name === "Appendices" ? "appendices" : undefined}>
            <h2>{part.name}</h2>
            <ol>
              {part.chapters.map((one) => {
                const mark = one.number === "0" ? "" : one.number;
                return (
                  <li key={one.page}>
                    {one.ready ? (
                      <a href={`book-${one.page}.html`} data-on={goOn("book-" + one.page, chapters)!.text}>
                        <b>{mark}</b>
                        {one.title}
                      </a>
                    ) : (
                      <span>
                        <b>{mark}</b>
                        {one.title} (not written yet)
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}
