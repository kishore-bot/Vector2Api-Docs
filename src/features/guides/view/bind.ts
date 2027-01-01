import { all } from "../../../core/dom";
import { activeSection, progress } from "../viewmodel/reading";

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

function bindContents() {
  const links = all<HTMLAnchorElement>("nav a");
  if (!links.length) return;
  const parts = links.map((a) => document.getElementById(a.hash.slice(1)));
  let tops: (number | undefined)[] = [],
    shown = -1;
  onScroll(
    () => (tops = parts.map((part) => part && part.getBoundingClientRect().top + scrollY || undefined)),
    () => {
      const active = activeSection(tops.map((top) => top && top - scrollY));
      if (active === shown) return;
      links[shown]?.classList.remove("active");
      links[active]?.classList.add("active");
      shown = active;
    },
  );
}

/** `measure` when the page has another size, `show` at most once for each frame: asking for
 *  places while the page scrolls makes the browser lay it out again. */
function onScroll(measure: () => void, show: () => void) {
  let asked = false;
  const again = () => {
    measure();
    show();
  };
  new ResizeObserver(again).observe(document.body);
  addEventListener("resize", again);
  addEventListener(
    "scroll",
    () => {
      if (!asked)
        requestAnimationFrame(() => {
          asked = false;
          show();
        });
      asked = true;
    },
    { passive: true },
  );
}

function bindProgress() {
  const line = document.querySelector<HTMLElement>(".reading");
  if (!line) return;
  let page = 0,
    screen = 0;
  onScroll(
    () => ([page, screen] = [document.documentElement.scrollHeight, innerHeight]),
    () => (line.style.transform = `scaleX(${progress(scrollY, page, screen)})`),
  );
}

export function bindGuide() {
  bindCopy();
  bindContents();
  bindProgress();
}
