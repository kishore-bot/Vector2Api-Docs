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
  const track = () => {
    const tops = links.map(
      (a) =>
        document.getElementById(a.hash.slice(1))?.getBoundingClientRect().top,
    );
    const active = activeSection(tops);
    links.forEach((a, i) => a.classList.toggle("active", i === active));
  };
  track();
  addEventListener("scroll", track, { passive: true });
}

function bindProgress() {
  const line = document.querySelector<HTMLElement>(".reading");
  if (!line) return;
  const update = () => {
    const page = document.documentElement.scrollHeight;
    line.style.transform = `scaleX(${progress(scrollY, page, innerHeight)})`;
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}

export function bindGuide() {
  bindCopy();
  bindContents();
  bindProgress();
}
