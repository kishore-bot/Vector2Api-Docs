import { all } from "../../core/dom";
import { map } from "../../core/lens";

const SVG = "http://www.w3.org/2000/svg";

/** The panes that bend what lies behind them, how wide their round edge is and how thick
 *  they are, in pixels. */
const lenses: [string, number, number, number][] = [
  // query, edge, depth, blur
  [".head", 26, 90, 1.8],
  [".display", 54, 230, 1.6],
  [".tutorial", 46, 190, 1.6],
  ["body.document #nav", 36, 130, 4],
];

/** One filter for one pane, made for its size: blur, then red, green and blue bent a little
 *  differently, as glass does it, and put together again. */
function lens(pane: HTMLElement, id: string, edge: number, depth: number, blur: number) {
  const width = pane.offsetWidth,
    height = pane.offsetHeight;
  if (!width || !height) return;
  const radius = parseFloat(getComputedStyle(pane).borderTopLeftRadius) || 0;
  const made = map({ width, height, radius, edge, depth }, width * height > 250_000 ? 2 : 1);
  const canvas = document.createElement("canvas");
  canvas.width = made.columns;
  canvas.height = made.rows;
  canvas.getContext("2d")!.putImageData(new ImageData(made.pixels, made.columns, made.rows), 0, 0);
  const size = `x="0" y="0" width="${width}" height="${height}"`;
  // Twice: a full colour value is half a scale away from the grey middle.
  const way = made.most * 2;
  const one = (name: string, more: number, row: number) =>
    `<feDisplacementMap in="soft" in2="map" scale="${way * more}" xChannelSelector="R" yChannelSelector="G" result="b${name}"/>` +
    `<feColorMatrix in="b${name}" values="${[0, 1, 2]
      .map((at) => (at === row ? [0, 0, 0, 0, 0].map((_, i) => (i === row ? 1 : 0)) : [0, 0, 0, 0, 0]).join(" "))
      .join(" ")} 0 0 0 1 0" result="${name}"/>`;
  let filter = document.getElementById(id);
  if (!filter) {
    filter = document.createElementNS(SVG, "filter") as unknown as HTMLElement;
    filter.id = id;
    document.querySelector("#lenses")!.append(filter);
  }
  for (const [key, value] of Object.entries({ x: 0, y: 0, width, height }))
    filter.setAttribute(key, String(value));
  filter.setAttribute("filterUnits", "userSpaceOnUse");
  filter.setAttribute("color-interpolation-filters", "sRGB");
  filter.innerHTML =
    `<feImage href="${canvas.toDataURL()}" ${size} preserveAspectRatio="none" result="map"/>` +
    `<feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="soft"/>` +
    one("r", 1.07, 0) + one("g", 1, 1) + one("b", 0.93, 2) +
    '<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>';
  pane.style.setProperty("--lens", `url(#${id})`);
}

/** Bends the light in the panes, and turns their bright rim with the pointer and the way
 *  down the page. */
export function bindLight() {
  const root = document.documentElement;
  if (root.classList.contains("lens")) {
    const waiting = new Map<Element, number>();
    lenses.forEach(([query, edge, depth, blur], i) => {
      for (const pane of all(query))
        new ResizeObserver(() => {
          clearTimeout(waiting.get(pane));
          const wait = pane.style.getPropertyValue("--lens") ? 160 : 0;
          waiting.set(pane, window.setTimeout(() => lens(pane, `lens-${i}`, edge, depth, blur), wait));
        }).observe(pane);
    });
  }
  let x = innerWidth * 0.3,
    y = 0,
    asked = false;
  const panes = all(".glass, .glass-button, .controls button");
  const turn = () => {
    asked = false;
    for (const pane of panes) {
      const box = pane.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) continue;
      const left = x - box.left,
        top = y - box.top;
      const angle = Math.atan2(top - box.height / 2, left - box.width / 2) + scrollY / 900;
      pane.style.setProperty("--turn", `${angle}rad`);
      pane.style.setProperty("--mx", `${left}px`);
      pane.style.setProperty("--my", `${top}px`);
    }
  };
  // At most once for each frame.
  const ask = () => {
    if (!asked) requestAnimationFrame(turn);
    asked = true;
  };
  const moved = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    [x, y] = [event.clientX, event.clientY];
    ask();
  };
  document.addEventListener("pointermove", moved, { passive: true });
  addEventListener("scroll", ask, { passive: true });
  ask();
}
