import { el } from "../../core/dom";

/** The menu of small screens. A page without one is left alone. */
export function bindDrawer() {
  if (!document.querySelector(".menu")) return { close() {} };
  const root = document.documentElement,
    menu = el(".menu"),
    list = el(".pages");
  const isOpen = () => root.classList.contains("open");
  const show = (open: boolean) => {
    root.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    el("main").inert = open;
    el("header").inert = open;
    if (open) {
      el(".close").focus();
      list.querySelector("[aria-current]")?.scrollIntoView({ block: "center" });
    } else menu.focus();
  };
  const close = () => {
    if (isOpen()) show(false);
  };
  menu.onclick = () => show(true);
  el(".close").onclick = el(".shade").onclick = () => show(false);
  matchMedia("(min-width: 901px)").onchange = close;
  addEventListener("pagehide", () => {
    try {
      sessionStorage.setItem("pages", String(list.scrollTop));
    } catch {
      // Storage is off: the list starts where the chosen page is.
    }
  });
  return { close };
}
