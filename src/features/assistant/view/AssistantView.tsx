import { ArrowDown, ArrowUp, Plus, Square } from "lucide-react";

export function AssistantView() {
  return (
    <section className="assistant" aria-label="Vecto">
      <div className="chat" id="chat" tabIndex={0} aria-label="Conversation">
        <div id="welcome">
          <div className="halo" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <h3>How can I help?</h3>
          <p id="active-guide" />
          <div className="tips">
            <button type="button">Write a public GET route</button>
            <button type="button">Explain a database model</button>
          </div>
        </div>
        <div id="setup" hidden>
          <strong>Vecto is not connected</strong>
          <p>
            Double-click <code>Start-Agent.cmd</code> (NVIDIA) or{" "}
            <code>Start-AI.cmd</code> (Gemini and others) in the docs folder,
            then open the address that it shows.{" "}
            <a href="ask_ai.html" target="_blank">
              How to set it up
            </a>
          </p>
          <button type="button" id="look">
            Look again
          </button>
        </div>
        <div id="talks" />
      </div>
      <button type="button" id="newest" hidden>
        <ArrowDown /> Newest
      </button>
      <p id="said" className="unseen" role="status" />
      <form id="prompt">
        <div className="entry">
          <textarea
            id="question"
            aria-label="Question for Vecto"
            aria-describedby="privacy"
            placeholder="Ask Vecto about this guide…"
            maxLength={1600}
            rows={1}
          />
          <div className="under">
            <label>
              <input type="checkbox" id="include" /> Include editor code
            </label>
            <span id="left" hidden />
            <button type="button" id="fresh" hidden title="New talk">
              <Plus /> New
            </button>
            <button type="submit" id="send" aria-label="Send question" disabled>
              <ArrowUp />
            </button>
            <button type="button" id="stop" aria-label="Stop the answer" hidden>
              <Square />
            </button>
          </div>
        </div>
        <p id="privacy">
          <span id="provider" data-state="looking">
            Connecting…
          </span>
          Your question, parts of the guides and the code that you include go to
          this provider. Leave out secrets.
        </p>
      </form>
    </section>
  );
}
