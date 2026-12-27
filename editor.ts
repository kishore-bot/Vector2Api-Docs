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
const get = <T extends HTMLElement = HTMLElement>(name: string) =>
  document.getElementById(name) as T;
const lang = get<HTMLSelectElement>("lang"),
  dialog = get<HTMLDialogElement>("workbench"),
  box = get("editor"),
  notice = get("notice");
const field = new Compartment();
const langs: Record<string, () => any> = {
  python,
  json,
  javascript,
  toml: () => StreamLanguage.define(toml),
  bash: () => StreamLanguage.define(shell),
  text: () => [],
};
box.replaceChildren();
const view = new EditorView({
  parent: box,
  extensions: [
    basicSetup,
    oneDark,
    EditorView.lineWrapping,
    EditorView.contentAttributes.of({ "aria-label": "Code editor" }),
    field.of(python()),
    EditorView.updateListener.of((v) => {
      const pos = v.state.selection.main.head,
        line = v.state.doc.lineAt(pos);
      get("line").textContent =
        "Ln " + line.number + ", Col " + (pos - line.from + 1);
    }),
  ],
});
const value = () => view.state.doc.toString();
lang.onchange = () =>
  view.dispatch({ effects: field.reconfigure(langs[lang.value]()) });
function insert(text: string, language: string) {
  lang.value = Object.hasOwn(langs, language)
    ? language
    : language === "sh"
      ? "bash"
      : "text";
  view.dispatch({
    annotations: isolateHistory.of("full"),
    changes: { from: 0, to: view.state.doc.length, insert: text },
    effects: field.reconfigure(langs[lang.value]()),
    selection: { anchor: 0 },
    scrollIntoView: true,
  });
  notice.textContent = "Review before use · Undo to restore";
}
get("undo").onclick = () => {
  undo(view);
  view.focus();
};
get("clip").onclick = async () => {
  try {
    await navigator.clipboard.writeText(value());
    notice.textContent = "Copied";
  } catch {
    view.dispatch({ selection: { anchor: 0, head: view.state.doc.length } });
    view.focus();
    notice.textContent = "Use Ctrl/Cmd+C";
  }
};
get("save").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([value()], { type: "text/plain" }));
  a.download =
    "example." +
    (
      {
        python: "py",
        javascript: "js",
        bash: "sh",
        text: "txt",
        toml: "toml",
        json: "json",
      } as Record<string, string>
    )[lang.value];

  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
const input = get<HTMLTextAreaElement>("question"),
  reply = get("response"),
  include = get<HTMLInputElement>("include"),
  form = get<HTMLFormElement>("prompt"),
  send = get<HTMLButtonElement>("send");
let ready = false,
  busy = false;
const page = location.pathname.split("/").pop() || "index.html";
get("active-guide").textContent = "Current guide · " + document.title.split(" · ")[0];
if(page!=="index.html"){const name=document.title.split(" · ")[0];const tips=document.querySelectorAll<HTMLButtonElement>(".tips button");tips[0].textContent="Explain "+name+" in simple terms";tips[1].textContent="Show an example from this guide"}get("exit").onclick = () => dialog.close();
async function status() {
  try {
    const config =
      location.protocol === "file:"
        ? null
        : await (await fetch("/api/status")).json();
    ready = Boolean(config?.ready);
    get("provider").textContent = ready
      ? config.label + " · " + config.model
      : "Vecto is offline";
  } catch {
    ready = false;
  }
  get("setup").hidden = ready;
  send.disabled = busy || !ready;
}
document.querySelectorAll<HTMLButtonElement>(".tips button").forEach(
  (b) =>
    (b.onclick = () => {
      input.value = b.innerText;
      input.focus();
    }),
);
input.onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    form.requestSubmit();
  }
};
function scroll() {
  reply.scrollIntoView({ block: "nearest" });
}
form.onsubmit = async (e) => {
  e.preventDefault();
  if (!ready || busy || !input.value.trim()) return;
  if (include.checked && value().length > 12000) {
    reply.textContent = "Include at most 12,000 characters of code.";
    scroll();
    return;
  }
  busy = true;
  send.disabled = true;
  reply.textContent = "Consulting the guides…";
  scroll();
  try {
    const response = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        page,
        question: input.value.trim(),
        code: include.checked ? value() : "",
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      reply.textContent = data.error;
      return;
    }
    reply.textContent = data.answer;
    if (data.code) {
      const pre = document.createElement("pre"),
        button = document.createElement("button");
      pre.textContent = data.code;
      button.textContent = "Use code in editor →";
      button.onclick = () => {
        insert(data.code, data.language);
        view.focus();
        box.scrollIntoView({ block: "nearest" });
      };
      reply.append(pre, button);
    }
    if (data.guides.length) {
      const label = document.createElement("h4");
      label.textContent = "Guides used";
      reply.append(label);
      for (const g of data.guides) {
        const a = document.createElement("a");
        a.href = g.url;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = g.title + (g.section ? " › " + g.section : "");
        reply.append(a);
      }
    }
  } catch {
    reply.textContent =
      "The docs server is unavailable. Reconnect and try again.";
  } finally {
    busy = false;
    send.disabled = false;
    include.checked = false;
    reply.scrollIntoView({ block: "start" });
  }
};
function open(trigger: HTMLElement) {
  const code = trigger.closest(".code");
  if (code) {
    const snippet = code.querySelector("code")!.textContent || "";
    if (
      value() &&
      value() !== snippet &&
      !confirm(
        "Replace the editor contents with this example? You can undo this change.",
      )
    )
      return;
    insert(snippet, code.querySelector("span")!.textContent || "text");
  }
  send.disabled = true;
  dialog.showModal();
  status();
  view.requestMeasure();
  if (code) {
    view.focus();
    box.scrollIntoView({ block: "nearest" });
  } else {
    input.focus();
    get("workbench").scrollTop = 0;
  }
}
window.addEventListener("workspace", (e) => open((e as CustomEvent).detail));

