import { all } from "../../../core/dom";

/** The reader of the book: the contents can be put away, the arrow keys and a swipe turn the page, and the text can be
 *  made larger. */
export function bindBook(larger: () => void) {
  if (!document.body.classList.contains("book")) return;
  const root = document.documentElement;
  const turn = (side: "before" | "after") => document.querySelector<HTMLAnchorElement>(".edge." + side)?.click();
  /** Keys and swipes on these mean something else. */
  const taken = (target: EventTarget | null) =>
    (target as Element).closest?.("input, select, textarea, pre, table, dialog, [contenteditable]") ||
    document.querySelector("dialog[open]") ||
    root.classList.contains("open");

  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || taken(e.target)) return;
    if (e.key === "ArrowLeft") turn("before");
    if (e.key === "ArrowRight") turn("after");
  });

  let from: [number, number] | undefined;
  document.addEventListener("touchstart", (e) => (from = e.touches.length === 1 && !taken(e.target) ? [e.touches[0].clientX, e.touches[0].clientY] : undefined), { passive: true });
  document.addEventListener(
    "touchend",
    (e) => {
      if (!from) return;
      const x = e.changedTouches[0].clientX - from[0], y = e.changedTouches[0].clientY - from[1];
      if (Math.abs(x) > 90 && Math.abs(y) < 40) turn(x > 0 ? "before" : "after");
    },
    { passive: true },
  );

  const [hide] = all(".fold");
  const show = (hidden: boolean) => {
    root.classList.toggle("folded", hidden);
    hide.setAttribute("aria-expanded", String(!hidden));
  };
  try {
    show(localStorage.folded === "1");
  } catch {
    show(false);
  }
  hide.onclick = () => {
    const hidden = !root.classList.contains("folded");
    show(hidden);
    try {
      localStorage.folded = hidden ? "1" : "0";
    } catch {
      // Storage is off: the choice lasts for this page.
    }
  };
  all(".size")[0].onclick = larger;
  all(".print")[0].onclick = () => print();
}
