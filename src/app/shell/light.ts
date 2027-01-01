import { all } from "../../core/dom";

/** How far the light must have turned before a rim is painted again, in radians. */
const STEP = 0.05;

/** Turns the bright rim of the panes with the pointer. Not with the way down the page: each
 *  turn paints the rim again, and a page that scrolls has no time for that. */
export function bindLight() {
  const panes = all(".glass, .glass-button, .controls button").map((pane) => ({ pane, turned: NaN }));
  let x = 0,
    y = 0,
    asked = false;
  const turn = () => {
    asked = false;
    // First all that is read, then all that is written: else each pane costs a layout.
    const boxes = panes.map(({ pane }) => pane.getBoundingClientRect());
    panes.forEach((one, i) => {
      const box = boxes[i];
      if (box.bottom < 0 || box.top > innerHeight) return;
      const left = x - box.left,
        top = y - box.top;
      const angle = Math.atan2(top - box.height / 2, left - box.width / 2);
      if (!(Math.abs(angle - one.turned) < STEP)) {
        one.turned = angle;
        one.pane.style.setProperty("--turn", `${angle}rad`);
      }
      // The light on the pane itself is seen only under the pointer.
      if (left < 0 || top < 0 || left > box.width || top > box.height) return;
      one.pane.style.setProperty("--mx", `${left}px`);
      one.pane.style.setProperty("--my", `${top}px`);
    });
  };
  document.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      [x, y] = [event.clientX, event.clientY];
      // At most once for each frame.
      if (!asked) requestAnimationFrame(turn);
      asked = true;
    },
    { passive: true },
  );
}

/** Lets each part of the start page come up once, when it is reached, and rests the light in
 *  the backdrop while the start of the page is out of sight. */
export function bindArrival() {
  const root = document.documentElement;
  const intro = document.querySelector(".intro");
  if (!intro) return;
  new IntersectionObserver(([entry]) => root.classList.toggle("away", !entry.isIntersecting)).observe(intro);
  const parts = all(".install, .request > *, .next > *, .more");
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries)
        if (isIntersecting) {
          target.classList.remove("waits");
          seen.unobserve(target);
        }
    },
    { rootMargin: "0px 0px -6% 0px" },
  );
  for (const part of parts) {
    // What is in sight already stays as it is.
    if (part.getBoundingClientRect().top < innerHeight) continue;
    part.classList.add("waits");
    seen.observe(part);
  }
}
