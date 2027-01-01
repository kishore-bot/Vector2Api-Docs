// Vecto and the editor come with their own styles, so a page does not carry them for a dialog that is not open.
import styles from "../../features/assistant/view/assistant.css" with { type: "text" };
import { el } from "../../core/dom";
import { askAi } from "../../core/features";
import { bindAssistant } from "../../features/assistant/view/bind";
import { bindEditor } from "../../features/editor/view/bind";

document.head.append(Object.assign(document.createElement("style"), { textContent: styles }));
const dialog = el<HTMLDialogElement>("#workbench");
const editor = bindEditor();
const assistant = askAi()
  ? bindAssistant({
      value: editor.value,
      use(code, language) {
        editor.insert(code, language);
        editor.show();
      },
    })
  : undefined;
el("#exit").onclick = () => dialog.close();
// Escape stops a running answer first. The next one closes.
dialog.oncancel = (e) => {
  if (assistant?.stop()) e.preventDefault();
};

/** Opened by "Edit" on an example, or by "Ask Vecto". */
function open(button: HTMLElement) {
  const block = button.closest(".code");
  if (block) {
    const text = block.querySelector("code")!.textContent || "";
    const language = block.querySelector(".language")!.textContent || "text";
    if (!editor.offer(text, language)) return;
  }
  dialog.showModal();
  void assistant?.refresh();
  editor.measure();
  if (block) editor.show();
  else {
    assistant?.focus();
    dialog.scrollTop = 0;
  }
}
window.addEventListener("workspace", (e) => open((e as CustomEvent).detail));
