import { all } from "../../../core/dom";
import { ask, status } from "../model/client";
import { LIMITS } from "../model/events";
import { AssistantViewModel, running, tips } from "../viewmodel/assistant";
import { talkView } from "./talk";

const get = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const NEAR = 90; // pixels from the end that still count as "at the end"

/** What the assistant needs of the editor. The app connects the two. */
export type Editor = {
  value(): string;
  use(code: string, language: string): void;
};

export function bindAssistant(editor: Editor) {
  const input = get<HTMLTextAreaElement>("question"),
    chat = get("chat"),
    talks = get("talks"),
    newest = get<HTMLButtonElement>("newest"),
    include = get<HTMLInputElement>("include"),
    form = get<HTMLFormElement>("prompt"),
    send = get<HTMLButtonElement>("send"),
    stop = get<HTMLButtonElement>("stop"),
    left = get("left"),
    provider = get("provider");
  const page = location.pathname.split("/").pop() || "index.html";
  const title = document.title.split(" · ")[0];
  const model = new AssistantViewModel({ ask, status });

  get("active-guide").textContent = "Current guide · " + title;
  const buttons = all<HTMLButtonElement>(".tips button");
  tips(page, title)?.forEach((tip, i) => (buttons[i].textContent = tip));
  for (const button of buttons)
    button.onclick = () => {
      const question = button.textContent ?? "";
      // Without a provider the question waits in the box.
      if (!model.ask(page, question, "")) {
        input.value = question;
        typed();
        input.focus();
      }
    };

  model.provider.watch(({ state, name }) => {
    provider.dataset.state = state;
    provider.textContent = { looking: "Connecting…", ready: name, offline: "Not connected" }[state];
    get("setup").hidden = state !== "offline";
  });
  const typed = () => {
    // The box grows with the question, up to the limit in the style sheet.
    input.style.height = "auto";
    input.style.height = input.scrollHeight + "px";
    const rest = LIMITS.question - input.value.length;
    left.hidden = rest > 200 && !model.problem.value;
    left.textContent = model.problem.value || rest + " left";
    send.disabled = !model.canSend.value || !input.value.trim();
  };
  model.canSend.watch(typed);
  model.problem.watch(typed);
  include.onchange = () => (model.problem.value = "");
  model.busy.watch((busy) => {
    // The button under the keyboard goes: the focus must not get lost with it.
    const had = document.activeElement === stop || document.activeElement === send;
    send.hidden = busy;
    stop.hidden = !busy;
    if (had) (busy ? stop : input).focus();
  });

  // Follows the answer only while the reader is at the end.
  const atEnd = () => chat.scrollHeight - chat.scrollTop - chat.clientHeight < NEAR;
  const toEnd = () => {
    chat.scrollTop = chat.scrollHeight;
    newest.hidden = true;
  };
  chat.onscroll = () => {
    if (atEnd()) newest.hidden = true;
  };
  newest.onclick = toEnd;

  const views = new Map<number, ReturnType<typeof talkView>>();
  const again = async () => {
    if (await model.again(page)) toEnd();
  };
  const drawAll = () => {
    const list = model.talks.value;
    const follow = atEnd();
    for (const [id, view] of views)
      if (!list.some((talk) => talk.id === id)) {
        view.root.remove();
        views.delete(id);
      }
    list.forEach((talk, i) => {
      const last = i === list.length - 1;
      let view = views.get(talk.id);
      if (!view) {
        view = talkView({ use: editor.use, again: () => void again() });
        views.set(talk.id, view);
        talks.append(view.root);
      }
      view.draw(talk, model.seconds.value, last);
    });
    get("welcome").hidden = list.length > 0;
    get("fresh").hidden = !list.length;
    if (follow) toEnd();
    else if (running(list.at(-1))) newest.hidden = false;
  };
  // Words come faster than the screen is drawn: once for each frame is enough.
  let asked = 0;
  const later = () => {
    asked ||= requestAnimationFrame(() => {
      asked = 0;
      drawAll();
    });
  };
  // A hidden tab gets no frames. It is drawn when the reader comes back.
  document.addEventListener("visibilitychange", () => document.hidden || drawAll());
  model.talks.watch(later);
  model.seconds.watch(later);

  // For screen readers: the start and the end, not each word.
  let stage = "";
  model.talks.watch((list) => {
    const talk = list.at(-1);
    const now = talk ? talk.id + (running(talk) ? "busy" : talk.stage) : "";
    if (now === stage) return;
    stage = now;
    get("said").textContent = !talk
      ? ""
      : running(talk)
        ? "Vecto is working on your question."
        : talk.stage === "done"
          ? "The answer is ready. " + talk.note
          : talk.note;
  });

  input.oninput = typed;
  input.onkeydown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const code = include.checked ? editor.value() : "";
    // Not sent: what was typed stays.
    if (!model.ask(page, input.value, code)) return;
    input.value = "";
    include.checked = false;
    typed();
    drawAll();
    toEnd();
  };
  stop.onclick = () => model.stop();
  get("fresh").onclick = () => {
    model.clear();
    input.focus();
  };
  get("look").onclick = () => void model.refresh();
  return {
    refresh: () => model.refresh(),
    focus: () => input.focus(),
    /** Escape stops an answer first, and closes the dialog only then. */
    stop: () => model.busy.value && (model.stop(), true),
  };
}
