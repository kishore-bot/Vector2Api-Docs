import { el } from "../../core/dom";
import { bindAssistant } from "../../features/assistant/view/bind";
import { bindEditor } from "../../features/editor/view/bind";

const dialog = el<HTMLDialogElement>("#workbench");
const editor = bindEditor();
const assistant = bindAssistant({
  value: editor.value,
  use(code, language) {
    editor.insert(code, language);
    editor.show();
  },
});
el("#exit").onclick = () => dialog.close();

/** Opened by "Edit" on an example, or by "Ask Vecto". */
function open(button: HTMLElement) {
  const block = button.closest(".code");
  if (block) {
    const text = block.querySelector("code")!.textContent || "";
    const language = block.querySelector("span")!.textContent || "text";
    if (!editor.offer(text, language)) return;
  }
  dialog.showModal();
  void assistant.refresh();
  editor.measure();
  if (block) editor.show();
  else {
    assistant.focus();
    dialog.scrollTop = 0;
  }
}
window.addEventListener("workspace", (e) => open((e as CustomEvent).detail));
