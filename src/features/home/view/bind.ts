import { all } from "../../../core/dom";
import { StepsViewModel } from "../viewmodel/steps";
import { tilt } from "../viewmodel/tilt";

export function bindHome(steps = new StepsViewModel()) {
  const buttons = all<HTMLButtonElement>("[data-step]");
  if (!buttons.length) return;
  for (const button of buttons)
    button.onclick = () => (steps.open.value = button.dataset.step!);
  steps.open.watch((open) => {
    for (const button of buttons)
      button.setAttribute("aria-pressed", String(button.dataset.step === open));
    for (const file of all("[data-file]"))
      file.hidden = file.dataset.file !== open;
  });
  const art = document.querySelector<HTMLElement>(".intro");
  if (!art) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  art.onpointermove = (e) => {
    if (calm.matches || e.pointerType === "touch") return;
    const lean = tilt({ x: e.clientX, y: e.clientY }, art.getBoundingClientRect());
    for (const [name, value] of Object.entries(lean))
      art.style.setProperty(name, value);
  };
  art.onpointerleave = () => {
    for (const name of ["--rx", "--ry", "--x", "--y"])
      art.style.removeProperty(name);
  };
}
