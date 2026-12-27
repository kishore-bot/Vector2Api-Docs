import { CodeXml, Copy, Download, Undo2 } from "lucide-react";

export function EditorView() {
  return (
    <section className="studio">
      <div className="tools">
        <CodeXml />
        <select aria-label="Editor language" id="lang">
          {["Python", "TOML", "JSON", "JavaScript", "Bash", "Text"].map(
            (s) => (
              <option key={s} value={s.toLowerCase()}>
                {s}
              </option>
            ),
          )}
        </select>
        <button id="undo" aria-label="Undo" title="Undo">
          <Undo2 />
        </button>
        <button id="clip" aria-label="Copy editor code" title="Copy">
          <Copy />
        </button>
        <button id="save" title="Download file" aria-label="Download file">
          <Download />
        </button>
      </div>
      <div id="editor">Loading editor…</div>
      <div className="foot">
        <span id="line">Ln 1, Col 1</span>
        <span role="status" id="notice">
          Edit only · Code is never executed
        </span>
      </div>
    </section>
  );
}
