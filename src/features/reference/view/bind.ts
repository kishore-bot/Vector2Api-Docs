import { all, el } from "../../../core/dom";
import { filterSymbols } from "../viewmodel/filter";

export function bindReference() {
  const input = document.querySelector<HTMLInputElement>("#filter");
  if (!input) return;
  const links = all(".symbols a");
  input.oninput = () => {
    const { shown, count } = filterSymbols(
      links.map((a) => a.textContent || ""),
      input.value,
    );
    links.forEach((a, i) => (a.hidden = !shown[i]));
    el("#count").textContent = count;
  };
}
