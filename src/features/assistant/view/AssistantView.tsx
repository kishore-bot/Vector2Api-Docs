import { ArrowUp } from "lucide-react";

export function AssistantView() {
  return (
    <section className="assistant">
      <div className="chat">
        <h3>How can I help?</h3>
        <p id="active-guide"></p>
        <div className="tips">
          <button>Write a public GET route</button>
          <button>Explain a database model</button>
        </div>
        <p id="provider" />
        <p>
          <a href="ask_ai.html" target="_blank">
            Provider setup
          </a>
          <a href="docs_mcp.html" target="_blank">
            Connect MCP
          </a>
        </p>
        <div id="setup" hidden>
          <strong>Connect a provider</strong>
          <p>
            Run <code>Start-AI.cmd</code> in the docs folder. Choose Gemini
            or a compatible API, then open the printed URL.
          </p>
        </div>{" "}
        <div id="response" aria-live="polite"></div>
      </div>
      <form id="prompt">
        <label>
          <input type="checkbox" id="include" /> Include editor code
        </label>
        <div>
          <textarea
            id="question"
            aria-label="Question for Vecto"
            placeholder="Ask Vecto about this guide…"
            required
            maxLength={1600}
            rows={3}
          />
          <button id="send" aria-label="Send question">
            <ArrowUp />
          </button>
        </div>
        <p>
          Your provider receives your question, relevant guide excerpts and
          any code you include. Leave out secrets.
        </p>
      </form>
    </section>
  );
}
