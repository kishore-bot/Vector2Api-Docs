import { all } from "../../../core/dom";
import { DisplayViewModel } from "../viewmodel/display";

export function bindHome() {
  const steps = all<HTMLButtonElement>("[data-step]");
  if (!steps.length) return;
  const model = new DisplayViewModel(steps.length);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const play: Record<string, () => void> = {
    send: () => model.send(calm.matches || document.documentElement.classList.contains("still")),
    back: () => model.go(model.at.value - 1),
    next: () => model.next(),
  };
  for (const button of all("[data-play]")) button.onclick = play[button.dataset.play!];
  steps.forEach((button, i) => (button.onclick = () => model.go(i)));
  const back = document.querySelector("[data-play=back]")!;
  model.at.watch((at) => {
    back.setAttribute("aria-disabled", String(at === 0));
    steps.forEach((button, i) =>
      i === at ? button.setAttribute("aria-current", "step") : button.removeAttribute("aria-current"),
    );
    for (const part of document.querySelectorAll<SVGElement>("[data-part]"))
      part.classList.toggle("unsent", Number(part.dataset.part) > at);
    for (const text of all("[data-text]")) text.hidden = Number(text.dataset.text) !== at;
  });
}
