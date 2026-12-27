import { Sparkles, X } from "lucide-react";
import { AssistantView } from "../../features/assistant/view/AssistantView";
import { EditorView } from "../../features/editor/view/EditorView";

/** The dialog with Vecto on one side and the code editor on the other. */
export function Workbench() {
  return (
    <dialog id="workbench" aria-label="Vecto and code editor">
      <div className="whead">
        <span className="orb">
          <Sparkles />
        </span>{" "}
        Vecto <small>Vector2API 2.0</small>
        <button id="exit" aria-label="Close workspace">
          <X />
        </button>
      </div>
      <div className="split">
        <AssistantView />
        <EditorView />
      </div>
    </dialog>
  );
}
