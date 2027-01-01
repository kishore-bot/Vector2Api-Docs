import { closable, el } from "../../../core/dom";
import { load } from "../model/index";
import { SearchViewModel } from "../viewmodel/search";

/** `allowed`: false while another dialog has the screen. `within`: the reader of the book finds only its own pages. */
export function bindSearch(allowed: () => boolean, within: (url: string) => boolean = () => true) {
  const dialog = el<HTMLDialogElement>("#find"),
    input = el<HTMLInputElement>("#find input"),
    results = el("#results");
  const model = new SearchViewModel(async () => (await load()).filter((one) => within(one.url)));
  closable(dialog);
  model.found.watch(({ hits, message }) => {
    results.replaceChildren(
      ...hits.map((hit) => {
        const a = document.createElement("a");
        a.href = hit.url;
        a.textContent = hit.title;
        if (hit.section) a.append(Object.assign(document.createElement("small"), { textContent: hit.section }));
        return a;
      }),
    );
    if (message) results.textContent = message;
  });
  input.oninput = () => model.type(input.value);

  const open = () => {
    if (!allowed()) return;
    dialog.showModal();
    input.focus();
    input.select();
    void model.open();
  };
  el(".search").onclick = open;
  if (!navigator.platform.includes("Mac")) el("kbd").textContent = "Ctrl K";

  /** The keys of the open dialog: Enter takes the first hit, arrows move. */
  const keys = (e: KeyboardEvent) => {
    if (!dialog.open) return;
    const links = Array.from(results.querySelectorAll("a"));
    const i = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === "Enter" && document.activeElement === input)
      links[0]?.click();
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const j = i + (e.key === "ArrowDown" ? 1 : -1);
      if (j < 0) input.focus();
      else links[j]?.focus();
    }
  };
  return { open, keys };
}
