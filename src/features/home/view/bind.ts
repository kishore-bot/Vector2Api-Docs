import { all } from "../../../core/dom";
import { journey } from "../viewmodel/journey";

type Ways = Record<string, { d: string; stations: [number, number][] }>;

/** How far along the path each station stands. */
function measure(d: string, stations: [number, number][]) {
  const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
  line.setAttribute("d", d);
  const length = line.getTotalLength();
  const samples = Array.from({ length: 201 }, (_, i) => line.getPointAtLength((length * i) / 200));
  const stops = stations.map(([x, y]) => {
    let best = 0, near = Infinity;
    samples.forEach((point, i) => {
      const far = (point.x - x) ** 2 + (point.y - y) ** 2;
      if (far < near) [best, near] = [i, far];
    });
    // The last station lies beyond the end of the way.
    return (length * best) / 200;
  });
  return { line, length, stops };
}

/** The line of the start page: a button sends a request, and the train shows where it goes. The page says the result
 *  at once; what moves only tells how it came about. */
function bindLine() {
  const buttons = all<HTMLButtonElement>("[data-send]");
  if (!buttons.length) return;
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const stages = all(".stage");
  let running: Animation[] = [];

  /** The marks of a finished request. */
  function settle(button: HTMLElement) {
    const stations = button.dataset.stations!.split(" ");
    const pieces = button.dataset.pieces!.split(" ");
    const status = Number(button.dataset.status);
    for (const one of buttons) one.setAttribute("aria-pressed", String(one === button));
    for (const result of all("[data-result]")) result.hidden = result.dataset.result !== button.dataset.send;
    for (const piece of document.querySelectorAll<SVGElement>("[data-piece]"))
      piece.classList.toggle("off", !pieces.includes(piece.dataset.piece!));
    for (const station of all("[data-station]")) {
      const name = station.dataset.station!;
      const stop = status >= 400 && name === stations.at(-1);
      station.classList.toggle("refused", stop);
      station.classList.toggle("passed", !stop && stations.includes(name));
      station.classList.toggle("unreached", !stations.includes(name));
      station.querySelector("em")!.textContent = String(status);
    }
  }

  function send(button: HTMLElement, move: boolean) {
    for (const one of running) one.cancel();
    running = [];
    settle(button);
    const status = Number(button.dataset.status);
    const result = document.querySelector<HTMLElement>(`[data-result="${button.dataset.send}"]`)!;
    const words = result.querySelector(".told")!.textContent;
    document.querySelector("[data-said]")!.textContent = `${button.textContent}: ${status}. ${words}`;
    const stage = stages.find((one) => one.getClientRects().length);
    const train = stage?.querySelector<HTMLElement>(".train");
    const still = !move || calm.matches || root.classList.contains("still");
    for (const one of stages) {
      const { d, stations } = (JSON.parse(one.dataset.ways!) as Ways)[button.dataset.send!];
      // Where the train stands at the end, for either drawing.
      const { line, length } = measure(d, stations);
      const [end, before] = [line.getPointAtLength(length), line.getPointAtLength(length - 2)];
      const units = Number(one.style.getPropertyValue("--units"));
      const parked = one.querySelector<HTMLElement>(".train")!;
      parked.style.left = `${(100 * end.x) / units}%`;
      parked.style.top = `${(100 * end.y) / parseFloat(one.style.aspectRatio.split("/")[1])}%`;
      parked.style.setProperty("--turn", `${(Math.atan2(end.y - before.y, end.x - before.x) * 180) / Math.PI}deg`);
    }
    if (still || !stage || !train) return;

    const refused = status >= 400;
    const { d, stations } = (JSON.parse(stage.dataset.ways!) as Ways)[button.dataset.send!];
    const { line, length, stops } = measure(d, stations);
    const units = Number(stage.style.getPropertyValue("--units"));
    const scale = stage.clientWidth / units;
    const full = stage.classList.contains("wide") ? 1170 : 600;
    const { time, at, passes } = journey(stops, length, full, refused);
    const end = line.getPointAtLength(length);
    const frames = at.map((distance) => {
      const point = line.getPointAtLength(distance);
      // The direction over the length of the train, so it turns through a bend and does not jump.
      const [a, b] = [line.getPointAtLength(distance - 14), line.getPointAtLength(distance + 14)];
      const turn = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      return {
        transform: `translate(${((point.x - end.x) * scale).toFixed(1)}px, ${((point.y - end.y) * scale).toFixed(1)}px) rotate(${turn.toFixed(1)}deg)`,
      };
    });
    const play = (element: Element | null, keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
      if (element) running.push(element.animate(keyframes, { fill: "backwards", ...options }));
    };
    play(train, frames, { duration: time });
    // Braking hard, the train rocks once. `translate` adds to the place it stands at.
    if (refused) {
      const [last, before] = [line.getPointAtLength(length), line.getPointAtLength(length - 2)];
      const angle = Math.atan2(last.y - before.y, last.x - before.x);
      const rock = [0, -6, 2.5, 0].map((by) => ({ translate: `${(by * Math.cos(angle)).toFixed(1)}px ${(by * Math.sin(angle)).toFixed(1)}px` }));
      play(train, rock, { delay: time - 60, duration: 320, easing: "ease-out", fill: "none" });
    }
    button.dataset.stations!.split(" ").forEach((name, i) => {
      const station = stage.querySelector(`[data-station="${name}"]`)!;
      const stop = refused && name === button.dataset.stations!.split(" ").at(-1);
      const when = stop ? Math.round(time * 0.82) : i === 0 ? 0 : passes[i];
      const pop = [{ opacity: 0, transform: "scale(0.3)" }, { opacity: 1, transform: "scale(1)" }];
      const spring = { delay: when, duration: stop ? 320 : 220, easing: "cubic-bezier(0.25, 1.9, 0.45, 1)" };
      play(station.querySelector(stop ? ".no" : ".ok"), pop, spring);
      if (stop) play(station.querySelector("em"), [{ opacity: 0, transform: "translate(-50%, 6px)" }, { opacity: 1, transform: "translate(-50%, 0)" }], { delay: when + 60, duration: 200 });
    });
    // What the request never reaches goes dim only when the train has said so.
    if (refused)
      for (const [query, from, to] of [[".off", 1, 0.22], [".unreached .far", 0, 1], [".unreached b", 1, 0.5]] as const)
        for (const part of stage.querySelectorAll(query)) play(part, [{ opacity: from }, { opacity: to }], { delay: time, duration: 250 });
    play(result, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], {
      delay: Math.round(time * (refused ? 0.82 : 0.95)), duration: 200, easing: "ease-out",
    });
  }

  for (const button of buttons) button.onclick = () => send(button, true);
  // Once by itself, when the page is really shown: then it waits for the reader.
  const first = () => send(buttons[0], true);
  const shown = () => setTimeout(first, 350);
  if ((document as { prerendering?: boolean }).prerendering)
    document.addEventListener("prerenderingchange", shown, { once: true });
  else shown();
}

/** On a phone the map is a list of lines that open. */
function bindMap() {
  const narrow = matchMedia("(max-width: 760px)");
  const fold = () => {
    for (const line of all<HTMLDetailsElement>(".map-line")) {
      line.open = !narrow.matches;
      line.querySelector("summary")!.tabIndex = narrow.matches ? 0 : -1;
    }
  };
  if (!document.querySelector(".map")) return;
  narrow.addEventListener("change", fold);
  fold();
}

export function bindHome() {
  bindLine();
  bindMap();
}
