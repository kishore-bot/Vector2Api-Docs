import { askAi } from "../../../core/features";
import type { ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Terminal,
  Check,
  FileCode,
  Braces,
  Workflow,
} from "lucide-react";
import { paths, steps } from "../model/home";
import { Crystal, Blueprint } from "./art";
const REPO = "https://github.com/kishore-bot/Vector2Api/blob/release/";
/** `chart` and `demo` belong to other features: the app puts them in. */
export function HomeView({
  snippets,
  chart,
  demo,
}: {
  snippets: string[];
  chart: ReactNode;
  demo: ReactNode;
}) {
  return (
    <>
      <section className="intro">
        <div className="scene">
          <Crystal />
        </div>
        <div className="copy">
          <div className="release">
            <i /> v2.0 <b /> Developer preview
          </div>
          <h1>
            Vector2API
            <br />
            <span>Documentation</span>
          </h1>
          <p>
            Build APIs in typed Python. A Rust engine handles routing,
            validation and HTTP/3.
          </p>
          <div className="ctas">
            <a href="start.html">
              Get started <ArrowRight />
            </a>
            <a href="reference.html">
              <BookOpen /> API reference
            </a>
          </div>
        </div>
      </section>
      <div className="paths">
        {paths.map(([id, label, desc], i) => (
          <a href={id + ".html"} key={id}>
            <Blueprint kind={i} />
            <div>
              <h2>
                {label} <ArrowUpRight />
              </h2>
              <p>{desc}</p>
            </div>
          </a>
        ))}
      </div>
      {chart}
      <section className="lab">
        <div>
          <div className="kicker">
            <Workflow /> Request lifecycle
          </div>
          <h2>From Python to JSON</h2>
          <p>
            Follow one request through the quickstart app. Select a step to see
            what changes.
          </p>
          <div className="steps">
            {steps.map(({ title }, i) => (
              <button type="button" key={title} data-step={i} aria-pressed={!i}>
                <b>0{i + 1}</b>
                {title}
                <ChevronRight />
              </button>
            ))}
          </div>
        </div>
        <div className="files">
          {snippets.map((snippet, i) => (
            <div key={i} hidden={i !== 0} data-file={i}>
              <div className="filename">
                {[<FileCode />, <Terminal />, <Braces />][i]}
                {steps[i].file}
                {i === 2 && (
                  <em>
                    <Check />
                    200 OK
                  </em>
                )}
              </div>
              <div dangerouslySetInnerHTML={{ __html: snippet }} />
            </div>
          ))}
        </div>
      </section>
      <section className="bench">
        <div className="kicker">
          <Terminal /> Vector Studio
        </div>
        <h2>Try a request</h2>
        <p>
          Explore the Orders example in a local simulation. No running server
          required.
        </p>
        {demo}
      </section>
      <div className="endlinks">
        <a href="studio.html">
          Open the Studio guide <ArrowRight />
        </a>
        <a href="docs_mcp.html">
          Connect MCP <ArrowRight />
        </a>
        {askAi() && (
          <a href="ask_ai.html">
            Set up Vecto <ArrowRight />
          </a>
        )}
      </div>
      <section className="bench" id="code-signing">
        <h2>Code signing policy</h2>
        <p>
          Free code signing provided by{" "}
          <a href="https://about.signpath.io">SignPath.io</a>, certificate by{" "}
          <a href="https://signpath.org">SignPath Foundation</a>. We are
          applying for it: no release is signed yet.
        </p>
        <p>
          Authors, reviewers and approvers:{" "}
          <a href="https://github.com/kishore-bot">kishore-bot</a>
        </p>
        <div className="endlinks">
          <a href={REPO + "CODE_SIGNING.md"}>
            Read the whole policy <ArrowRight />
          </a>
          <a href={REPO + "PRIVACY.md"}>
            Privacy policy <ArrowRight />
          </a>
        </div>
      </section>
    </>
  );
}
