import { Sparkles, X } from "lucide-react";
import { askAi } from "../../core/features";
import { AssistantView } from "../../features/assistant/view/AssistantView";
import { EditorView } from "../../features/editor/view/EditorView";

/** The dialog with the code editor, and with Vecto beside it when it is on. */
export function Workbench() {
  const chat = askAi();
  return (
    <dialog id="workbench" aria-label={chat ? "Vecto and code editor" : "Code editor"}>
      <div className="whead">
        <span className="orb">
          <Sparkles />
        </span>{" "}
        {chat ? "Vecto" : "Code editor"} <small>Vector2API 2.0</small>
        <button id="exit" aria-label="Close workspace">
          <X />
        </button>
      </div>
      <div className={chat ? "split" : "split alone"}>
        {chat && <AssistantView />}
        <EditorView />
      </div>
    </dialog>
  );
}
