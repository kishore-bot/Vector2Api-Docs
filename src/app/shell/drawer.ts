import { el } from "../../core/dom";

/** The menu of small screens. */
export function bindDrawer() {
  const root = document.documentElement,
    menu = el(".menu"),
    nav = el("#nav");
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
  const current = el("#nav [aria-current]");
  if (current.offsetTop > nav.clientHeight - 80)
    nav.scrollTop = current.offsetTop - 150;
  return { close };
}
