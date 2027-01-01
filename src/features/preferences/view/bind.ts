import { closable, el } from "../../../core/dom";
import { names } from "../model/preferences";
import { PreferencesViewModel } from "../viewmodel/preferences";

export function bindPreferences() {
  const root = document.documentElement;
  const model = new PreferencesViewModel((name) =>
    root.classList.contains(name),
  );
  for (const name of names)
    model.on[name].watch((on) => root.classList.toggle(name, on));
  // A page made ready in advance can be older than the last choice.
  document.addEventListener("prerenderingchange", () => {
    try {
      for (const name of names) model.on[name].value = localStorage[name] === "1";
    } catch {
      // Storage is off: there is no other choice.
    }
  });
  el(".theme").onclick = () => model.toggle("light");

  const dialog = el<HTMLDialogElement>("#prefs");
  closable(dialog);
  el(".settings").onclick = () => dialog.showModal();
  const glass = el<HTMLInputElement>("#glass"),
    large = el<HTMLInputElement>("#large"),
    still = el<HTMLInputElement>("#still");
  model.on.solid.watch((on) => (glass.checked = !on));
  model.on.large.watch((on) => (large.checked = on));
  model.on.still.watch((on) => (still.checked = on));
  glass.onchange = () => model.set("solid", !glass.checked);
  large.onchange = () => model.set("large", large.checked);
  still.onchange = () => model.set("still", still.checked);
  return { isOpen: () => dialog.open };
}
