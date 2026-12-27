import "./interactions";
export {};
declare global {
  interface Window {
    docsIndex: Entry[];
  }
}
const el = <T extends HTMLElement = HTMLElement>(q: string) =>
  document.querySelector<T>(q)!;
const root = document.documentElement;
function toggle(name: string, on = !root.classList.contains(name)) {
  root.classList.toggle(name, on);
  try {
    localStorage[name] = on ? "1" : "0";
  } catch {}
}
el(".theme").onclick = () => toggle("light");
const prefs = el<HTMLDialogElement>("#prefs"),
  find = el<HTMLDialogElement>("#find");
el(".settings").onclick = () => prefs.showModal();
for (const dialog of [prefs, find]) {
  dialog.querySelector("button")!.onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
}
const glass = el<HTMLInputElement>("#glass"),
  large = el<HTMLInputElement>("#large");
glass.checked = !root.classList.contains("solid");
glass.onchange = () => toggle("solid", !glass.checked);
large.checked = root.classList.contains("large");
large.onchange = () => toggle("large", large.checked);
const menu = el(".menu"),
  nav = el("#nav");
function drawer(show: boolean) {
  root.classList.toggle("open", show);
  menu.setAttribute("aria-expanded", String(show));
  el("main").inert = show;
  el("header").inert = show;
  if (show) el(".close").focus();
  else menu.focus();
}
menu.onclick = () => drawer(true);
el(".close").onclick = el(".shade").onclick = () => drawer(false);
matchMedia("(min-width: 901px)").onchange = () => {
  if (root.classList.contains("open")) drawer(false);
};
const current = el("#nav [aria-current]");
if (current.offsetTop > nav.clientHeight - 80)
  nav.scrollTop = current.offsetTop - 150;
const input = el<HTMLInputElement>("#find input"),
  results = el("#results");
type Entry = { title: string; body: string; section: string; url: string };
let index: Entry[] = [];
function render() {
  const words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const hits = index
    .map((item) => {
      const fields = [item.title, item.section, item.body].map((s) =>
        s.toLowerCase(),
      );
      const scores = words.map(
        (w) => [10, 6, 1][fields.findIndex((f) => f.includes(w))] || 0,
      );
      return {
        item,
        score: scores.includes(0) ? 0 : scores.reduce((a, b) => a + b, 1),
      };
    })
    .filter((x) => x.score && (words.length || !x.item.section))
    .sort((a, b) => b.score - a.score)
    .slice(0, 15);
  results.replaceChildren();
  for (const { item } of hits) {
    const a = document.createElement("a");
    a.href = item.url;
    a.textContent = item.title + (item.section ? "  ›  " + item.section : "");
    results.append(a);
  }
  if (!hits.length) results.textContent = "No matches. Try a shorter term.";
}
async function search() {
  if (prefs.open) return;
  if (root.classList.contains("open")) drawer(false);
  find.showModal();
  input.focus();
  input.select();
  if (!index.length) {
    results.textContent = "Loading guides…";
    try {
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "search.js";
        script.onload = () => resolve();
        script.onerror = reject;
        document.head.append(script);
      });
      index = window.docsIndex;
    } catch {
      results.textContent = "Search could not load. Reopen to retry.";
      return;
    }
  }
  render();
}
el(".search").onclick = search;
if (!navigator.platform.includes("Mac")) el("kbd").textContent = "Ctrl K";
input.oninput = render;
document.addEventListener("keydown", (e) => {
  if (document.getElementById("workbench")?.hasAttribute("open")) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    search();
  }
  if (e.key === "Escape" && root.classList.contains("open")) drawer(false);
  if (!find.open) return;
  const links = Array.from(results.querySelectorAll("a"));
  const i = links.indexOf(document.activeElement as HTMLAnchorElement);
  if (e.key === "Enter" && document.activeElement === input) links[0]?.click();
  if (["ArrowDown", "ArrowUp"].includes(e.key)) {
    e.preventDefault();
    const j = i + (e.key === "ArrowDown" ? 1 : -1);
    if (j < 0) input.focus();
    else links[j]?.focus();
  }
});
document.querySelectorAll<HTMLButtonElement>("[data-copy]").forEach(
  (btn) =>
    (btn.onclick = async () => {
      const pre = btn.closest(".code")!.querySelector("pre")!;
      try {
        await navigator.clipboard.writeText(pre.textContent || "");
        btn.classList.add("done");
        btn.querySelector("span")!.textContent = "Copied";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(pre);
        getSelection()?.removeAllRanges();
        getSelection()?.addRange(range);
        btn.querySelector("span")!.textContent = "Press Ctrl/Cmd+C";
      }
      setTimeout(() => {
        btn.classList.remove("done");
        btn.querySelector("span")!.textContent = "Copy";
      }, 1800);
    }),
);
const links = Array.from(document.querySelectorAll<HTMLAnchorElement>("nav a"));
function track() {
  const active = links
    .filter(
      (a) =>
        (document.getElementById(a.hash.slice(1))?.getBoundingClientRect()
          .top ?? Infinity) < 130,
    )
    .at(-1);
  for (const a of links) a.classList.toggle("active", a === active);
}
if (links.length) {
  track();
  addEventListener("scroll", track, { passive: true });
}

let workspace: Promise<void> | undefined;
document.querySelectorAll<HTMLElement>(".ask,[data-edit]").forEach(
  (node) =>
    (node.onclick = async () => {
      workspace ??= new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "editor.js";
        script.onload = () => resolve();
        script.onerror = reject;
        document.head.append(script);
      });
      try {
        await workspace;
        window.dispatchEvent(new CustomEvent("workspace", { detail: node }));
      } catch {
        workspace = undefined;
        alert("The code editor could not load. Please retry.");
      }
    }),
);
const still = el<HTMLInputElement>("#still");
still.checked = root.classList.contains("still");
still.onchange = () => toggle("still", still.checked);
