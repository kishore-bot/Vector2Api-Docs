/** The 3D line on a canvas over the flat drawing. It draws only while something moves: at rest no frame is asked for. */
import { BASE, height, held, lamps, matrix, project, ride, slower } from "../../model/scene";
import { tall, wide, type Station } from "../../model/track";
import type { Mount, Request } from "./api";
import { renderer, type Colour, type Mesh } from "./gl";
import { world, type Palette } from "./world";

/** How much of the drawing the canvas covers beyond the stage: roofs stand above it. */
const AROUND = { wide: { x: 40, top: 66, bottom: 26 }, tall: { x: 10, top: 24, bottom: 16 } };
const NAMES = ["bg", "text", "muted", "line", "edge", "raise", "solid", "c", "ok", "no"] as const;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

function colours(from: Element) {
  const style = getComputedStyle(from);
  return Object.fromEntries(
    NAMES.map((name) => {
      const hex = style.getPropertyValue("--" + name).trim().slice(1);
      const long = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex;
      return [name, [0, 2, 4].map((i) => parseInt(long.slice(i, i + 2), 16) / 255) as Colour];
    }),
  ) as Palette;
}

export const mount: Mount = async (stage, first, lost) => {
  const layout = stage.classList.contains("wide") ? wide : tall;
  const around = AROUND[layout.name];
  const box = { left: -around.x, top: -around.top, width: layout.width + 2 * around.x, height: layout.height + around.top + around.bottom };
  const canvas = document.createElement("canvas");
  const card = renderer(canvas);
  if (!card) return;
  // Making the context and building the world are two tasks, so that neither of them holds the page for long.
  await new Promise((next) => setTimeout(next));
  const share = (v: number, of: number) => `${(100 * v) / of}%`;
  Object.assign(canvas.style, {
    position: "absolute", pointerEvents: "none",
    left: share(box.left, layout.width), top: share(box.top, layout.height),
    width: share(box.width, layout.width), height: share(box.height, layout.height),
  });
  stage.prepend(canvas);

  // `world` asks for its meshes in the same order each time: new colours need no new meshes.
  const meshes: Mesh[] = [];
  const build = () => {
    let next = 0;
    return world(layout, (points) => (meshes[next++] ??= card.mesh(points)), colours(stage));
  };
  let scene = build();
  let request = first;
  let way = ride(layout, first.stations);
  let run: { start: number; time: number; at: number[] } | undefined;
  const aim = [0, 0], view = [0, 0];
  let frame = 0, last = 0, refresh = 16.7, seen = true, dead = false;
  let sharp = { ratio: Math.min(devicePixelRatio || 1, 2), late: 0 };
  // At rest nothing is drawn, so the last frame may take its time: it is drawn with fine edges on every computer.
  let fine = false, soon = 0;
  const labels = [...stage.querySelectorAll<HTMLElement>("[data-station]")];
  let placed = "";

  function size() {
    const width = Math.round((stage.clientWidth * box.width * (fine ? 2 : sharp.ratio)) / layout.width);
    const height = Math.round((width * box.height) / box.width);
    if (width && (canvas.width !== width || canvas.height !== height)) [canvas.width, canvas.height] = [width, height];
  }

  /** The names and numbers are text of the page: they go where their thing is seen. */
  function label(now: ReturnType<typeof turned>) {
    const scale = stage.clientWidth / layout.width;
    const moves = labels.map((one) => {
      const name = one.dataset.station as Station;
      const [x, y] = layout.stations[name];
      const roof = name === "python" && layout.name === "wide" ? scene.sign() : undefined;
      const [sx, sy] = roof ? project(layout, now, roof.x, roof.high, roof.y) : project(layout, now, x, height(layout, [x, y]), y);
      return `${((sx - x) * scale).toFixed(1)}px ${((sy - y) * scale).toFixed(1)}px`;
    });
    if (moves.join() === placed) return;
    placed = moves.join();
    labels.forEach((one, i) => (one.style.translate = moves[i]));
  }

  function turned(gone: number) {
    const base = BASE[layout.name];
    // It goes along with the wagon a little, and looks where the pointer is: never more than 6 degrees away.
    const along = layout.name === "wide" ? way.at(gone).x / layout.width - 0.5 : 0;
    return { pitch: base.pitch + view[1] * 2.5, shear: base.shear + view[0] * 0.04 + along * 0.06 };
  }

  function draw(now: number): void {
    frame = 0;
    const gap = last ? now - last : 0;
    if (gap) refresh = Math.max(6, Math.min(refresh, gap));
    if (!card!.ready()) return ask();
    const started = performance.now();
    const refused = request.status >= 400;
    const since = run ? Math.max(0, now - run.start) : Infinity;
    const t = run ? clamp(since / run.time) : 1;
    let gone = way.end;
    if (run && t < 1) {
      const step = t * (run.at.length - 1), i = Math.floor(step);
      gone = run.at[i] + (run.at[i + 1] - run.at[i]) * (step - i);
    }
    // Refused, it comes to a stop before the barrier.
    const stop = refused ? held(layout, way.stops.at(-1)!) : undefined;
    const at = stop ? (gone * stop.wagon) / way.end : gone;
    // Braking hard, the wagon rocks once.
    const rock = run && refused ? clamp((since - run.time + 60) / 320) : 0;
    const eased = clamp((gap || 16) / 110);
    let turning = false;
    for (const i of [0, 1]) {
      view[i] += (aim[i] - view[i]) * eased;
      if (Math.abs(aim[i] - view[i]) < 0.02) view[i] = aim[i];
      else turning = true;
    }

    clearTimeout(soon);
    if (run || turning) fine = false;
    size();
    const eye = turned(gone);
    const lit = lamps(request.stations, request.status, way.stops, at, !run || t >= (refused ? 0.82 : 1));
    const reached = !run || !refused ? 1 : clamp((since - run.time) / 250);
    const items = [
      ...scene.still,
      ...scene.state(request.stations, reached, lit),
      ...scene.wagon(way.at(at - Math.sin(rock * Math.PI) * (1 - rock) * 12)),
    ];
    if (stop) {
      const post = way.at(stop.barrier);
      const drop = run ? smooth(clamp((t - 0.55) / 0.3)) : 1;
      items.push(...scene.barrier(post, drop));
    }
    const drawn = card!.draw(matrix(layout, eye, box), scene.shadows, items);
    if (!drawn) return drop(true);
    label(eye);
    stage.classList.add("three");

    if (run && since > run.time + 340) run = undefined;
    const more = run || turning;
    last = more ? now : 0;
    if (!fine) sharp = slower(sharp, performance.now() - started, gap, refresh);
    if (more) ask();
    // Not at once: the names and the answer still move in.
    else if (!fine)
      soon = window.setTimeout(() => {
        fine = true;
        ask();
      }, 400);
  }

  function ask() {
    if (!frame && seen && !dead && !document.hidden) frame = requestAnimationFrame(draw);
  }

  /** Nobody looks: the request is simply done, and drawn once when it is looked at again. */
  function rest(away: boolean) {
    if (away) {
      cancelAnimationFrame(frame);
      [frame, last, run] = [0, 0, undefined];
    } else ask();
  }
  const looked = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    rest(!seen);
  });
  looked.observe(stage);
  const hidden = () => rest(document.hidden);
  document.addEventListener("visibilitychange", hidden);
  const sized = new ResizeObserver(ask);
  sized.observe(stage);
  const themed = new MutationObserver(() => {
    scene = build();
    ask();
  });
  themed.observe(document.documentElement, { attributeFilter: ["class"] });
  const area = stage.parentElement!;
  const point = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const at = stage.getBoundingClientRect();
    aim[0] = e.type === "pointerleave" ? 0 : Math.min(1, Math.max(-1, (2 * (e.clientX - at.left)) / at.width - 1));
    aim[1] = e.type === "pointerleave" ? 0 : Math.min(1, Math.max(-1, (2 * (e.clientY - at.top)) / at.height - 1));
    ask();
  };
  area.addEventListener("pointermove", point);
  area.addEventListener("pointerleave", point);

  function drop(broken = false) {
    if (dead) return;
    dead = true;
    clearTimeout(soon);
    cancelAnimationFrame(frame);
    looked.disconnect();
    sized.disconnect();
    themed.disconnect();
    document.removeEventListener("visibilitychange", hidden);
    area.removeEventListener("pointermove", point);
    area.removeEventListener("pointerleave", point);
    stage.classList.remove("three");
    for (const one of labels) one.style.translate = "";
    canvas.remove();
    if (broken) lost();
    else card!.lose();
  }
  canvas.addEventListener("webglcontextlost", () => drop(true));

  const go = (next: Request, time?: number, at?: number[]) => {
    request = next;
    way = ride(layout, next.stations);
    run = time && seen && !document.hidden ? { start: performance.now(), time, at: at! } : undefined;
    last = 0;
    ask();
  };
  go(first);
  return { run: (next, time, at) => go(next, time, at), park: (next) => go(next), drop: () => drop() };
};
