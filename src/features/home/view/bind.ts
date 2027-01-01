import { all } from "../../../core/dom";
import { journey } from "../viewmodel/journey";
import { ride } from "../model/scene";
import { tall, wide, type Station } from "../model/track";
import { line3d } from "./load";

/** The line of the start page: a button sends a request, and the train shows where it goes. The page says the result
 *  at once; what moves only tells how it came about. */
function bindLine() {
  const buttons = all<HTMLButtonElement>("[data-send]");
  if (!buttons.length) return;
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const stages = all(".stage");
  let running: Animation[] = [];
  const asked = (button: HTMLElement) => ({ stations: button.dataset.stations!.split(" ") as Station[], status: Number(button.dataset.status) });
  let sent: HTMLElement = buttons[0];
  const solid = line3d(buttons[0].closest<HTMLElement>(".live")!, () => asked(sent));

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

  /** A run that nobody could see waits until the line is looked at, and is then made once. */
  let waiting: IntersectionObserver | undefined;
  function hold(button: HTMLElement, stage: HTMLElement) {
    waiting = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        waiting!.disconnect();
        send(button, true, true);
      },
      { threshold: 0.3 },
    );
    waiting.observe(stage);
  }

  /** `again`: the answer is on the page already, only the line is still to run. */
  function send(button: HTMLElement, move: boolean, again = false) {
    waiting?.disconnect();
    for (const one of running) one.cancel();
    running = [];
    settle(button);
    sent = button;
    const status = Number(button.dataset.status);
    const result = document.querySelector<HTMLElement>(`[data-result="${button.dataset.send}"]`)!;
    const words = result.querySelector(".told")!.textContent;
    document.querySelector("[data-said]")!.textContent = `${button.textContent}: ${status}. ${words}`;
    const stage = stages.find((one) => one.getClientRects().length);
    const train = stage?.querySelector<HTMLElement>(".train");
    const still = !move || calm.matches || root.classList.contains("still");
    const drawn = stages.map((one) => {
      const layout = one.classList.contains("wide") ? wide : tall;
      const way = ride(layout, asked(button).stations);
      // Where the train stands at the end, for either drawing.
      const end = way.at(way.end);
      const parked = one.querySelector<HTMLElement>(".train")!;
      parked.style.left = `${(100 * end.x) / layout.width}%`;
      parked.style.top = `${(100 * end.y) / layout.height}%`;
      parked.style.setProperty("--turn", `${(end.yaw * 180) / Math.PI}deg`);
      return { layout, way, end };
    });
    const scene = solid.scene();
    if (still || !stage || !train) return scene?.park(asked(button));
    const room = stage.getBoundingClientRect();
    if (Math.min(room.bottom, innerHeight) - Math.max(room.top, 0) < 0.3 * room.height) {
      scene?.park(asked(button));
      return hold(button, stage);
    }

    const refused = status >= 400;
    const { layout, way, end } = drawn[stages.indexOf(stage)];
    const scale = stage.clientWidth / layout.width;
    const full = layout === wide ? 1170 : 600;
    const { time, at, passes } = journey(way.stops, way.end, full, refused);
    const frames = at.map((distance) => {
      // The direction is taken over the length of the train, so it turns through a bend and does not jump.
      const point = way.at(distance);
      const turn = (point.yaw * 180) / Math.PI;
      return {
        transform: `translate(${((point.x - end.x) * scale).toFixed(1)}px, ${((point.y - end.y) * scale).toFixed(1)}px) rotate(${turn.toFixed(1)}deg)`,
      };
    });
    const play = (element: Element | null, keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
      if (element) running.push(element.animate(keyframes, { fill: "backwards", ...options }));
    };
    // With the scene the wagon, the lamps and the track move there: here only the words do.
    scene?.run(asked(button), time, at);
    if (!scene) play(train, frames, { duration: time });
    // Braking hard, the train rocks once. `translate` adds to the place it stands at.
    if (refused && !scene) {
      const angle = end.yaw;
      const rock = [0, -6, 2.5, 0].map((by) => ({ translate: `${(by * Math.cos(angle)).toFixed(1)}px ${(by * Math.sin(angle)).toFixed(1)}px` }));
      play(train, rock, { delay: time - 60, duration: 320, easing: "ease-out", fill: "none" });
    }
    button.dataset.stations!.split(" ").forEach((name, i) => {
      const station = stage.querySelector(`[data-station="${name}"]`)!;
      const stop = refused && name === button.dataset.stations!.split(" ").at(-1);
      const when = stop ? Math.round(time * 0.82) : i === 0 ? 0 : passes[i];
      const pop = [{ opacity: 0, transform: "scale(0.3)" }, { opacity: 1, transform: "scale(1)" }];
      const spring = { delay: when, duration: stop ? 320 : 220, easing: "cubic-bezier(0.25, 1.9, 0.45, 1)" };
      if (!scene) play(station.querySelector(stop ? ".no" : ".ok"), pop, spring);
      if (stop) play(station.querySelector("em"), [{ opacity: 0, transform: "translate(-50%, 6px)" }, { opacity: 1, transform: "translate(-50%, 0)" }], { delay: when + 60, duration: 200 });
    });
    // What the request never reaches goes dim only when the train has said so.
    if (refused)
      for (const [query, from, to] of [[".off", 1, 0.22], [".unreached .far", 0, 1], [".unreached b", 1, 0.5]] as const)
        for (const part of stage.querySelectorAll(scene && query !== ".unreached b" ? ":not(*)" : query)) play(part, [{ opacity: from }, { opacity: to }], { delay: time, duration: 250 });
    if (!again) play(result, [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], {
      delay: Math.round(time * (refused ? 0.82 : 0.95)), duration: 200, easing: "ease-out",
    });
  }

  let touched = false;
  const narrow = matchMedia("(max-width: 760px)");
  for (const button of buttons)
    button.onclick = () => {
      touched = true;
      send(button, true);
      // On a phone a button at the foot of the window has its answer below it: bring it in, as little as it takes.
      if (narrow.matches) document.querySelector(`[data-result="${button.dataset.send}"] .got`)!.scrollIntoView({ block: "nearest" });
    };
  // Once by itself, when the page is really shown: then it waits for the reader.
  const first = () => touched || send(buttons[0], true);
  // It waits a moment for the scene, so that the wagon does not change its shape on the way.
  const soon = new Promise((done) => setTimeout(done, 1200));
  const shown = () => setTimeout(() => void Promise.race([solid.ready, soon]).then(first), 350);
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
