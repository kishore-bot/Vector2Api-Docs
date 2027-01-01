import { el } from "../../core/dom";

/** The menu of small screens. */
export function bindDrawer() {
  const root = document.documentElement,
    menu = el(".menu"),
    list = el(".pages");
  const isOpen = () => root.classList.contains("open");
  const show = (open: boolean) => {
    root.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    el("main").inert = open;
    el("header").inert = open;
    if (open) el(".close").focus();
    else menu.focus();
  };
  const close = () => {
    if (isOpen()) show(false);
  };
  menu.onclick = () => show(true);
  el(".close").onclick = el(".shade").onclick = () => show(false);
  matchMedia("(min-width: 901px)").onchange = close;
  // The list stays where the reader left it, and moves only when the chosen page is out of sight.
  list.scrollTop = Number(sessionStorage.getItem("pages")) || 0;
  addEventListener("pagehide", () => sessionStorage.setItem("pages", String(list.scrollTop)));
  const current = el("#nav [aria-current]");
  const at = current.offsetTop - list.scrollTop;
  if (at < 0 || at > list.clientHeight - 60) list.scrollTop = current.offsetTop - 150;
  return { close };
}
