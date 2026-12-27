import { all } from "../../../core/dom";
import { ask, status, type Reply } from "../model/client";
import { AssistantViewModel, tips } from "../viewmodel/assistant";

const get = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;

/** What the assistant needs of the editor. The app connects the two. */
export type Editor = {
  value(): string;
  use(code: string, language: string): void;
};

export function bindAssistant(editor: Editor) {
  const input = get<HTMLTextAreaElement>("question"),
    reply = get("response"),
    include = get<HTMLInputElement>("include"),
    form = get<HTMLFormElement>("prompt"),
    send = get<HTMLButtonElement>("send");
  const page = location.pathname.split("/").pop() || "index.html";
  const title = document.title.split(" · ")[0];
  const model = new AssistantViewModel({ ask, status });

  get("active-guide").textContent = "Current guide · " + title;
  const buttons = all<HTMLButtonElement>(".tips button");
  tips(page, title)?.forEach((tip, i) => (buttons[i].textContent = tip));
  for (const button of buttons)
    button.onclick = () => {
      input.value = button.innerText;
      input.focus();
    };

  model.provider.watch((name) => (get("provider").textContent = name));
  model.needsSetup.watch((needed) => (get("setup").hidden = !needed));
  model.canSend.watch((can) => (send.disabled = !can));
  model.reply.watch((given) => {
    draw(reply, given, editor);
    if (given.answer) reply.scrollIntoView({ block: "nearest" });
  });

  input.onkeydown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const code = include.checked ? editor.value() : "";
    if (!(await model.ask({ page, question: input.value, code }))) return;
    include.checked = false;
    reply.scrollIntoView({ block: "start" });
  };
  return { refresh: () => model.refresh(), focus: () => input.focus() };
}

/** Everything of the provider is put in as text, never as HTML. */
function draw(box: HTMLElement, given: Partial<Reply>, editor: Editor) {
  box.textContent = given.answer ?? "";
  if (given.code) {
    const { code, language = "text" } = given;
    const pre = document.createElement("pre"),
      button = document.createElement("button");
    pre.textContent = code;
    button.textContent = "Use code in editor →";
    button.onclick = () => editor.use(code, language);
    box.append(pre, button);
  }
  if (!given.guides?.length) return;
  const label = document.createElement("h4");
  label.textContent = "Guides used";
  box.append(label);
  for (const guide of given.guides) {
    const a = document.createElement("a");
    a.href = guide.url;
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = guide.title + (guide.section ? " › " + guide.section : "");
    box.append(a);
  }
}
