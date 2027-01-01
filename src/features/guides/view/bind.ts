import { all } from "../../../core/dom";
import { activeSection } from "../viewmodel/reading";

function bindCopy() {
  for (const button of all<HTMLButtonElement>("[data-copy]"))
    button.onclick = async () => {
      const pre = button.closest(".code")!.querySelector("pre")!;
      const label = button.querySelector("span")!;
      try {
        await navigator.clipboard.writeText(pre.textContent || "");
        button.classList.add("done");
        label.textContent = "Copied";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(pre);
        getSelection()?.removeAllRanges();
        getSelection()?.addRange(range);
        label.textContent = "Press Ctrl/Cmd+C";
      }
      setTimeout(() => {
        button.classList.remove("done");
        label.textContent = "Copy";
      }, 1800);
    };
}

/** The dot goes to the section that is read. Asked only when a heading crosses the reading line: never while the
 *  page merely scrolls. */
function bindContents() {
  const links = all<HTMLAnchorElement>(".toc a");
  if (!links.length) return;
  const dot = document.querySelector<HTMLElement>(".toc .dot")!;
  const parts = links.map((a) => document.getElementById(a.hash.slice(1)));
  const gone = document.querySelector<HTMLElement>(".toc .gone")!;
  let shown = -2;
  /** Puts the dot and the read part of the line where they belong. A list that is put away has no size: then it waits
   *  until it is seen. */
  const place = () => {
    const height = gone.parentElement!.offsetHeight;
    if (!height || shown < -1) return;
    // Before the first heading the dot waits at the top of the line.
    const at = shown < 0 ? 0 : links[shown].offsetTop;
    const down = shown < 0 ? 0 : at + 8;
    dot.classList.add("on");
    dot.style.transform = `translateY(${down}px)`;
    gone.style.transform = `scaleY(${down / height})`;
    // A long list scrolls along, so the dot stays in sight.
    const box = dot.closest<HTMLElement>(".toc")!;
    if (at < box.scrollTop || at > box.scrollTop + box.clientHeight - 90) box.scrollTop = at - box.clientHeight / 2;
  };
  const show = () => {
    const active = activeSection(parts.map((part) => part?.getBoundingClientRect().top));
    if (active === shown) return;
    links[shown]?.classList.remove("active");
    links[active]?.classList.add("active");
    shown = active;
    place();
  };
  // Also when the list is opened, and when its lines wrap anew.
  new ResizeObserver(place).observe(gone.parentElement!);
  // Everything above the reading line counts as seen, so a heading that is jumped over changes state too.
  let watcher: IntersectionObserver | undefined;
  const watch = () => {
    watcher?.disconnect();
    watcher = new IntersectionObserver(show, { rootMargin: `1000000px 0px ${130 - innerHeight}px 0px`, threshold: [0, 1] });
    for (const part of parts) if (part) watcher.observe(part);
  };
  addEventListener("resize", watch);
  watch();
}

/** A drawing that is made line by line waits until it is seen, and is made once. */
function bindSeen() {
  const watcher = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries)
        if (isIntersecting) {
          target.classList.add("seen");
          watcher.unobserve(target);
        }
    },
    { threshold: 0.2 },
  );
  // Without this script nothing waits: the drawing is whole.
  for (const drawing of all(".releases table, .listing")) {
    drawing.classList.add("waiting");
    watcher.observe(drawing);
  }
}

export function bindGuide() {
  bindCopy();
  bindContents();
  bindSeen();
}
