/** Brings the 3D line to the page: after the first paint, only when the line is seen, and only where it costs the
 *  reader nothing. Everywhere else the flat line stays. */
import { loadScript } from "../../../core/dom";
import { wants3d } from "../model/scene";
import type { Request, Scene } from "./scene/api";

export function line3d(live: HTMLElement, now: () => Request) {
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const narrow = matchMedia("(max-width: 760px)");
  let scene: Scene | undefined;
  let script: Promise<void> | undefined;
  let seen = false, broken = false, building = false;
  let there: () => void;
  /** Resolves when the scene stands, or never will. */
  const ready = new Promise<void>((done) => (there = done));

  const wanted = () => {
    const net = (navigator as { connection?: { saveData?: boolean } }).connection;
    return !broken && wants3d({
      webgl: "WebGL2RenderingContext" in window,
      reduce: calm.matches,
      still: root.classList.contains("still"),
      save: !!net?.saveData || matchMedia("(prefers-reduced-data: reduce)").matches,
    });
  };

  async function update() {
    if (!wanted()) {
      scene?.drop();
      scene = undefined;
      return there();
    }
    if (scene || building || !seen) return;
    try {
      await (script ??= loadScript(live.dataset.scene!));
    } catch {
      broken = true;
      return there();
    }
    const stage = [...live.querySelectorAll<HTMLElement>(".stage")].find((one) => one.getClientRects().length);
    if (!stage || scene || !wanted()) return there();
    building = true;
    const built = await window.line3d?.(stage, now(), () => {
      scene = undefined;
      broken = true;
    });
    building = false;
    if (!built) broken = true;
    // While it was built the reader may have switched motion off, or turned the window.
    else if (!wanted() || !stage.getClientRects().length) built.drop();
    else {
      scene = built;
      scene.park(now());
    }
    there();
  }

  const start = () => {
    new IntersectionObserver((entries, watch) => {
      if (!entries.some((one) => one.isIntersecting)) return;
      watch.disconnect();
      seen = true;
      void update();
    }).observe(live);
    // Not seen: the first request does not wait for the scene.
    setTimeout(() => !seen && there(), 200);
    calm.addEventListener("change", update);
    new MutationObserver(update).observe(root, { attributeFilter: ["class"] });
    narrow.addEventListener("change", () => {
      scene?.drop();
      scene = undefined;
      void update();
    });
    if (!wanted()) there();
  };
  // A page that is only made ready for later gets no graphics card.
  const painted = () => requestAnimationFrame(() => setTimeout(start, 0));
  if ((document as { prerendering?: boolean }).prerendering)
    document.addEventListener("prerenderingchange", painted, { once: true });
  else painted();
  return { ready, scene: () => scene };
}
