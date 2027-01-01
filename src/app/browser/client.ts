import { all, loadScript } from "../../core/dom";
import { bindBook } from "../../features/book/view/bind";
import { bindGuide } from "../../features/guides/view/bind";
import { bindHome } from "../../features/home/view/bind";
import { bindPreferences } from "../../features/preferences/view/bind";
import { bindReference } from "../../features/reference/view/bind";
import { bindSearch } from "../../features/search/view/bind";
import { bindDemo } from "../../features/studio/view/bind";
import { bindDrawer } from "../shell/drawer";

const preferences = bindPreferences();
const drawer = bindDrawer();
const inBook = document.body.classList.contains("book");
const search = bindSearch(
  () => {
    if (preferences.isOpen()) return false;
    drawer.close();
    return true;
  },
  (url) => !inBook || url.startsWith("book"),
);
bindBook(() => preferences.toggle("large"));
bindHome();
bindDemo();
bindReference();
bindGuide();

// A list of stations unfolds when the reader opens it, not when the page does.
document.addEventListener("click", (e) => (e.target as Element).closest("summary")?.parentElement!.classList.add("clicked"));

document.addEventListener("keydown", (e) => {
  if (document.getElementById("workbench")?.hasAttribute("open")) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    search.open();
  }
  if (e.key === "Escape") drawer.close();
  search.keys(e);
});

// The editor is large. It is loaded with the first click on it or on Vecto.
let workbench: Promise<void> | undefined;
for (const button of all(".ask,[data-edit]"))
  button.onclick = async () => {
    workbench ??= loadScript("editor.js");
    button.ariaBusy = "true";
    try {
      await workbench;
      window.dispatchEvent(new CustomEvent("workspace", { detail: button }));
    } catch {
      workbench = undefined;
      alert("The code editor could not load. Please retry.");
    } finally {
      button.ariaBusy = null;
    }
  };
