import { askAi } from "../../../core/features";
import type { Quickstart } from "../model/home";
import type { Stop } from "../model/map";
import type { Answered } from "../model/probes";
import { LiveLine } from "./LiveLine";
import { NetworkMap } from "./NetworkMap";

const REPO = "https://github.com/kishore-bot/Vector2Api/blob/release/";

/** The chapters of the book with a number, as a line of stations. The name of the one under the pointer stands below. */
function BookStrip({ pages }: { pages: Stop[] }) {
  const chapters = pages.flatMap(({ id, title, group }) => {
    const found = group === "The book" && /^(\d+)\. (.+)$/.exec(title);
    return found ? [{ id, number: Number(found[1]), name: found[2] }] : [];
  });
  return (
    <section className="strip line-book">
      <h2>
        <a href="book.html">The book</a>
      </h2>
      <p>{chapters.length} chapters, from the first route to an app in production. Each one shows code that ran.</p>
      <ol>
        {chapters.map(({ id, number, name }) => (
          <li key={id}>
            <a href={id + ".html"}>
              <b>{number}</b>
              <span>{name}</span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** `snippets`: install and app.py as code blocks. */
export function HomeView({
  start,
  snippets: [install, app],
  probes,
  pages,
  scene = "scene.js",
}: {
  start: Quickstart;
  snippets: string[];
  probes: Answered[];
  pages: Stop[];
  /** The file of the 3D line. */
  scene?: string;
}) {
  return (
    <>
      <section className="intro">
        <h1>
          Typed Python.
          <br />
          Rust engine.
        </h1>
        <div className="pitch">
          <p>
            Vector2API 2.0 is an API framework. You write typed Python classes, and the engine routes the calls, checks
            the input and writes the answers.
          </p>
          <p className="links">
            <a className="primary-button" href="start.html">
              Quickstart
            </a>
            <a className="second-button" href="book.html">
              Read the book
            </a>
          </p>
        </div>
      </section>
      <LiveLine probes={probes} scene={scene} />
      <section className="network">
        <h2>Every guide, on one map</h2>
        <NetworkMap pages={pages} />
      </section>
      <section className="request">
        <div>
          <h2>A first app</h2>
          <p>
            The class <code>Greetings</code> becomes the path <code>/greetings</code>, and its method <code>hello</code>{" "}
            becomes <code>/greetings/hello</code>.
          </p>
          <div dangerouslySetInnerHTML={{ __html: install }} />
          <p className="small">Python 3.15 on Linux or Windows, x86-64. This is a test version.</p>
        </div>
        <div>
          <div dangerouslySetInnerHTML={{ __html: app }} />
          <div className="reply">
            <p>
              <b>{start.method}</b> {start.path}
            </p>
            <p>
              <strong>{start.status}</strong> <code>{start.body}</code>
            </p>
          </div>
          <p className="small">
            Save it as <code>app.py</code> beside a <code>vector.toml</code>, then run <code>vector2 dev</code>.{" "}
            <a href="start.html#a-first-app-by-hand">The whole first app</a>
          </p>
        </div>
      </section>
      <BookStrip pages={pages} />
      <footer className="colophon">
        <div id="team">
          <h2>The Team CodeX</h2>
          <p>We make Vector2API. The code is public, and you can write to us.</p>
          <p className="links">
            <a href="about.html">About us</a>
            <a href="contact.html">Contact us</a>
            {askAi() && <a href="ask_ai.html">Set up Vecto</a>}
          </p>
        </div>
        <div id="code-signing">
          <h2>Code signing</h2>
          <p>
            The Windows files are not signed yet, so Windows may warn about them. Every release is built by GitHub
            Actions from public code. Authors, reviewers and approvers:{" "}
            <a href="https://github.com/kishore-bot">kishore-bot</a>
          </p>
          <p className="links">
            <a href={REPO + "CODE_SIGNING.md"}>Read the whole policy</a>
            <a href={REPO + "PRIVACY.md"}>Privacy policy</a>
          </p>
        </div>
      </footer>
    </>
  );
}
