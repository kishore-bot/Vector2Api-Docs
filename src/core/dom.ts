/** Small helpers for the `bind.ts` files. Nothing else touches the page. */
export const el = <T extends HTMLElement = HTMLElement>(query: string) =>
  document.querySelector<T>(query)!;
export const all = <T extends HTMLElement = HTMLElement>(query: string) =>
  Array.from(document.querySelectorAll<T>(query));

/** Loads one of our own scripts when it is first needed. */
export function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve();
    script.onerror = reject;
    document.head.append(script);
  });
}

/** Closes a dialog by its button and by a click beside it. */
export function closable(dialog: HTMLDialogElement) {
  dialog.querySelector("button")!.onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
}
