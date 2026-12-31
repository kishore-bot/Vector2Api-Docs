import { askAi } from "../../../core/features";
import { paths, type Quickstart } from "../model/home";
import { Display } from "./Display";

const REPO = "https://github.com/kishore-bot/Vector2Api/blob/release/";

/** `snippets`: install and app.py as code blocks. `tutorial`: page and title of each step. */
export function HomeView({
  start,
  snippets: [install, app],
  tutorial,
}: {
  start: Quickstart;
  snippets: string[];
  tutorial: string[][];
}) {
  return (
    <>
      <section className="intro">
        <div className="pitch">
          <h1>
            <span>Typed Python.</span>
            <br />
            <span>Rust engine.</span>
          </h1>
          <p>
            Vector2API 2.0 is an API framework: you write typed Python classes, and the engine
            routes the calls, checks the input and writes the answers.
          </p>
          <p className="links">
            <a className="primary-button" href="start.html">
              Quickstart
            </a>
            <a className="glass-button" href="reference.html">
              API reference
            </a>
          </p>
        </div>
        <Display start={start} />
        <div className="install">
          <div dangerouslySetInnerHTML={{ __html: install }} />
          <small>Python 3.15 on Linux or Windows, x86-64. This is a test version.</small>
        </div>
      </section>
      <section className="request">
        <div>
          <h2>The app that answers it</h2>
          <p>
            The request above is the one of the quickstart. The class <code>Greetings</code> becomes
            the path <code>/greetings</code>. The method <code>hello</code> becomes{" "}
            <code>/greetings/hello</code> under it.
          </p>
          <p>
            Save the code as <code>app.py</code> beside a <code>vector.toml</code>, then run{" "}
            <code>vector2 dev</code>. <a href="start.html#a-first-app-by-hand">The whole first app</a>
          </p>
        </div>
        <div className="source" dangerouslySetInnerHTML={{ __html: app }} />
      </section>
      <section className="next">
        <div className="tutorial glass">
          <h2>
            <a href="tutorial-01.html">Build a todo app</a>
          </h2>
          <p>{tutorial.length} steps, from an empty folder to a release. One app grows over all of them.</p>
          <ol>
            {tutorial.map(([id, title]) => (
              <li key={id}>
                <a href={id + ".html"}>{title}</a>
              </li>
            ))}
          </ol>
        </div>
        <dl>
          {paths.map(([id, label, desc]) => (
            <div key={id}>
              <dt>
                <a href={id + ".html"}>{label}</a>
              </dt>
              <dd>{desc}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="more">
        <h2>Also here</h2>
        <ul>
          <li>
            <a href="performance.html">Performance</a>: the Todo API measured beside Go, Spring
            Boot and FastAPI, with the test conditions.
          </li>
          <li>
            <a href="studio.html">Vector Studio guide</a>, with an Orders example that you can try
            without a server.
          </li>
          <li>
            <a href="docs_mcp.html">Connect MCP</a> to read these docs from your editor.
          </li>
          {askAi() && (
            <li>
              <a href="ask_ai.html">Set up Vecto</a>, the assistant of these docs.
            </li>
          )}
        </ul>
      </section>
      <section className="more" id="team">
        <h2>The Team CodeX</h2>
        <p>We make Vector2API. The code is public, and you can write to us.</p>
        <p className="links">
          <a className="glass-button" href="about.html">
            About us
          </a>
          <a className="glass-button" href="contact.html">
            Contact us
          </a>
        </p>
      </section>
      <section className="more" id="code-signing">
        <h2>Code signing</h2>
        <p>
          The Windows files are not signed yet, so Windows may warn about them. Every release is
          built by GitHub Actions from public code.
        </p>
        <p>
          Authors, reviewers and approvers: <a href="https://github.com/kishore-bot">kishore-bot</a>
        </p>
        <p className="links">
          <a href={REPO + "CODE_SIGNING.md"}>Read the whole policy</a>
          <a href={REPO + "PRIVACY.md"}>Privacy policy</a>
        </p>
      </section>
    </>
  );
}
