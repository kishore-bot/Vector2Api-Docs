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
  const flow = steps[0].closest<HTMLElement>(".flow")!,
    line = document.querySelector<HTMLElement>(".wire dl")!;
  const place = () => {
    const chosen = steps[model.at.value];
    flow.style.setProperty("--from", `${chosen.offsetLeft}px`);
    flow.style.setProperty("--wide", `${chosen.offsetWidth}px`);
    line.style.setProperty("--long", `${line.offsetHeight}px`);
    line.style.setProperty("--way", String(model.at.value / (steps.length - 1)));
  };
  flow.classList.add("glides");
  addEventListener("resize", place);
  model.at.watch((at) => {
    place();
    back.setAttribute("aria-disabled", String(at === 0));
    steps.forEach((button, i) =>
      i === at ? button.setAttribute("aria-current", "step") : button.removeAttribute("aria-current"),
    );
    for (const part of document.querySelectorAll<SVGElement>("[data-part]"))
      part.classList.toggle("unsent", Number(part.dataset.part) > at);
    for (const text of all("[data-text]")) text.hidden = Number(text.dataset.text) !== at;
  });
  // The first time that the reader sees it, the request goes on its way by itself.
  const seen = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      play.send();
    },
    { threshold: 0.45 },
  );
  seen.observe(flow.closest(".display")!);
}
