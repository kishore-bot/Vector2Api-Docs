import { running, type Talk, waiting } from "../viewmodel/assistant";
import { blocks } from "../viewmodel/markdown";
import { type CodeActions, drawer } from "./markdown";

const STEPS = [
  ["search", "Search"],
  ["think", "Think"],
  ["write", "Write"],
  ["check", "Check"],
] as const;

const TEMPLATE = `
<div class="you"><p></p><small hidden>with the code of the editor</small></div>
<div class="vecto">
  <div class="doing">
    <div class="orbit" aria-hidden="true"><i></i><i></i><i></i></div>
    <div><strong></strong><ol aria-hidden="true">${STEPS.map(([id, name]) => `<li data-step="${id}">${name}</li>`).join("")}</ol></div>
    <time></time>
  </div>
  <div class="ghost" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="said"></div>
  <p class="notice" hidden></p>
  <button type="button" class="retry" hidden></button>
  <div class="used" hidden><span>From the guides</span></div>
</div>`;

/** One question and its answer on the page. The template is ours; all given text is put in as text. */
export function talkView(actions: CodeActions & { again(): void }) {
  const root = document.createElement("article");
  root.className = "talk";
  root.innerHTML = TEMPLATE;
  const find = <T extends HTMLElement = HTMLElement>(query: string) => root.querySelector<T>(query)!;
  const question = find(".you p"),
    included = find(".you small"),
    doing = find(".doing strong"),
    time = find("time"),
    note = find(".notice"),
    retry = find<HTMLButtonElement>(".retry"),
    used = find(".used"),
    steps = [...root.querySelectorAll<HTMLElement>("[data-step]")];
  const answer = drawer(find(".said"), actions);
  retry.onclick = () => actions.again();
  let guides = "";

  return {
    root,
    /** `newest`: only the newest question can be asked again. */
    draw(talk: Talk, seconds: number, newest: boolean) {
      const busy = running(talk);
      root.dataset.stage = talk.stage;
      root.classList.toggle("busy", busy);
      root.classList.toggle("empty", busy && !talk.text);
      root.setAttribute("aria-busy", String(busy));
      question.textContent = talk.question;
      included.hidden = !talk.code;
      if (busy) {
        doing.textContent = waiting(talk.stage, seconds);
        time.textContent = seconds < 3 ? "" : seconds + " s";
        const stage = talk.stage === "again" ? "write" : talk.stage;
        const at = STEPS.findIndex(([id]) => id === stage);
        steps.forEach((step, i) => (step.dataset.is = i < at ? "past" : i === at ? "now" : "next"));
      }
      answer(blocks(talk.text));
      note.textContent = talk.note;
      note.hidden = !talk.note;
      retry.hidden = busy || !newest || talk.stage === "done";
      retry.disabled = talk.after > 0;
      retry.textContent = talk.after > 0 ? `Try again in ${talk.after} s` : "Try again";
      // Links are shown with the answer, not before: until then they would jump.
      const shown = busy ? "" : JSON.stringify(talk.guides);
      if (shown === guides) return;
      guides = shown;
      used.querySelectorAll("a").forEach((a) => a.remove());
      used.hidden = busy || !talk.guides.length || talk.stage !== "done";
      for (const guide of talk.guides) {
        const a = document.createElement("a");
        a.href = guide.url;
        a.target = "_blank";
        a.rel = "noopener";
        a.textContent = guide.title + (guide.section ? " › " + guide.section : "");
        used.append(a);
      }
    },
  };
}
