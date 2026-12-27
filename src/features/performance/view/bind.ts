import { el } from "../../../core/dom";
import { ChartViewModel, type Metric } from "../viewmodel/chart";

function bar(server: string, value: string, width: string) {
  const row = document.createElement("div"),
    name = document.createElement("span"),
    track = document.createElement("div"),
    fill = document.createElement("i"),
    number = document.createElement("b");
  row.className = "row";
  name.textContent = server;
  number.textContent = value;
  fill.style.width = width;
  track.append(fill);
  row.append(name, track, number);
  return row;
}

export function bindChart() {
  const load = document.querySelector<HTMLSelectElement>("#load");
  if (!load) return;
  const work = el<HTMLSelectElement>("#work"),
    metric = el<HTMLSelectElement>("#metric");
  const model = new ChartViewModel({
    load: load.value,
    work: work.value,
    metric: metric.value as Metric,
  });
  load.onchange = () => model.choose({ load: load.value });
  work.onchange = () => model.choose({ work: work.value });
  metric.onchange = () => model.choose({ metric: metric.value as Metric });
  model.shown.watch((shown) => {
    for (const option of Array.from(work.options))
      option.disabled = !shown.works.has(option.value);
    work.value = shown.work;
    el(".unit span").textContent = shown.unit;
    el(".unit strong").textContent = shown.hint;
    el("#bars").replaceChildren(
      ...shown.rows.map((r) => bar(r.server, r.value, r.width)),
    );
    el("#lock").hidden = !shown.locksDiffer;
    el("#target").textContent = shown.against;
  });
}
