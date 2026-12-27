import { EditorView, basicSetup } from "codemirror";
import { Compartment } from "@codemirror/state";
import { undo, isolateHistory } from "@codemirror/commands";
import { python } from "@codemirror/lang-python";
import { javascript } from "@codemirror/lang-javascript";
import { json } from "@codemirror/lang-json";
import { oneDark } from "@codemirror/theme-one-dark";
import { StreamLanguage } from "@codemirror/language";
import { toml } from "@codemirror/legacy-modes/mode/toml";
import { shell } from "@codemirror/legacy-modes/mode/shell";
import type { Extension } from "@codemirror/state";
import { EditorViewModel } from "../viewmodel/editor";

const get = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const modes: Record<string, () => Extension> = {
  python,
  json,
  javascript,
  toml: () => StreamLanguage.define(toml),
  bash: () => StreamLanguage.define(shell),
  text: () => [],
};

export function bindEditor(model = new EditorViewModel()) {
  const box = get("editor"),
    languages = get<HTMLSelectElement>("lang"),
    mode = new Compartment();
  box.replaceChildren();
  const view = new EditorView({
    parent: box,
    extensions: [
      basicSetup,
      oneDark,
      EditorView.lineWrapping,
      EditorView.contentAttributes.of({ "aria-label": "Code editor" }),
      mode.of(python()),
      EditorView.updateListener.of((v) => {
        const at = v.state.selection.main.head,
          line = v.state.doc.lineAt(at);
        model.moved(line.number, at - line.from + 1);
      }),
    ],
  });
  const value = () => view.state.doc.toString();

  model.language.watch((language) => {
    languages.value = language;
    view.dispatch({ effects: mode.reconfigure(modes[language]()) });
  });
  model.notice.watch((text) => (get("notice").textContent = text));
  model.place.watch((text) => (get("line").textContent = text));
  languages.onchange = () => (model.language.value = languages.value);
  get("undo").onclick = () => {
    undo(view);
    view.focus();
  };
  get("clip").onclick = async () => {
    try {
      await navigator.clipboard.writeText(value());
      model.copied(true);
    } catch {
      view.dispatch({ selection: { anchor: 0, head: view.state.doc.length } });
      view.focus();
      model.copied(false);
    }
  };
  get("save").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([value()], { type: "text/plain" }));
    a.download = model.fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };

  function insert(text: string, language: string) {
    view.dispatch({
      annotations: isolateHistory.of("full"),
      changes: { from: 0, to: view.state.doc.length, insert: text },
      selection: { anchor: 0 },
      scrollIntoView: true,
    });
    model.took(language);
  }
  function show() {
    view.focus();
    box.scrollIntoView({ block: "nearest" });
  }
  return {
    value,
    insert,
    show,
    /** Puts in an example, after a question when code would be lost. */
    offer(text: string, language: string) {
      const question =
        "Replace the editor contents with this example? You can undo this change.";
      if (model.mustAsk(value(), text) && !confirm(question)) return false;
      insert(text, language);
      return true;
    },
    measure: () => view.requestMeasure(),
  };
}
