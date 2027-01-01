import { all } from "../../../core/dom";
import { isChapter } from "../model/parts";

/** A chapter keeps its place; the title page offers to go on there. Its button has its room from the start. */
function bindPlace() {
  // A page that is only made ready behind a link was not read: it waits until it is shown. And a page that comes back
  // asks again, because the reader has been elsewhere since.
  const later = () => addEventListener("pageshow", (e: PageTransitionEvent) => e.persisted && keepPlace());
  if ((document as { prerendering?: boolean }).prerendering)
    document.addEventListener("prerenderingchange", () => (keepPlace(), later()), { once: true });
  else (keepPlace(), later());
}

function keepPlace() {
  const page = location.pathname.split("/").pop()!.replace(".html", "");
  const resume = document.querySelector<HTMLAnchorElement>("[data-resume]");
  try {
    if (isChapter(page)) localStorage.reading = page;
    if (!resume) return;
    const last = document.querySelector<HTMLAnchorElement>(`a[data-on][href="${localStorage.reading}.html"]`);
    if (!last) return;
    resume.href = last.getAttribute("href")!;
    resume.textContent = last.dataset.on!;
    resume.classList.add("known");
  } catch {
    // Storage is off: there is no place to go on from.
  }
}

/** A click on the book opens its cover and turns the first page; then the chapter opens. */
function bindTome() {
  const tome = document.querySelector<HTMLAnchorElement>(".tome");
  if (!tome) return;
  tome.addEventListener("click", (e) => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("still");
    if (still || e.button || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    tome.classList.add("opening");
    setTimeout(() => location.assign(tome.href), 370);
  });
  // Back from the chapter the book is shut again.
  addEventListener("pageshow", () => tome.classList.remove("opening"));
}

/** The reader of the book: the contents can be put away, the arrow keys and a swipe turn the page, and the text can be
 *  made larger. */
export function bindBook(larger: () => void) {
  if (!document.body.classList.contains("book")) return;
  const root = document.documentElement;
  bindPlace();
  bindTome();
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
