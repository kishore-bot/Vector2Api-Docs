/** Each one is a class of the page and a key in the browser's own storage. */
export const names = ["light", "large", "still"] as const;
export type Preference = (typeof names)[number];

export function save(name: Preference, on: boolean) {
  try {
    localStorage[name] = on ? "1" : "0";
  } catch {
    // Storage can be off. The choice then lasts for this page.
  }
}
/** Runs in the head of each page, before anything is drawn: no flash of the other theme, and the contents of the book
 *  that were put away do not show for a moment. */
export const early = `try{document.documentElement.className=[${[...names, "folded"]
  .map((name) => `'${name}'`)
  .join(",")}].filter(x=>localStorage[x]==='1').join(' ')}catch{}`;
