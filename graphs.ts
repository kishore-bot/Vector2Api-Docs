import { results } from "./measurements";
const load = document.querySelector<HTMLSelectElement>("#load");
if (load) {
  const work = document.querySelector<HTMLSelectElement>("#work")!,
    metric = document.querySelector<HTMLSelectElement>("#metric")!,
    bars = document.querySelector<HTMLElement>("#bars")!;
  const units = {
    rate: "Requests per second",
    latency: "P99 latency in milliseconds",
    memory: "Server memory in MB",
  };
  function draw() {
    const set = results.filter((r) => r.load === load!.value);
    for (const option of Array.from(work.options))
      option.disabled = !set.some((r) => r.work === option.value);
    if (!set.some((r) => r.work === work.value)) work.value = set[0].work;
    const key = metric.value as keyof typeof units;
    const rows = set.filter((r) => r.work === work.value);
    const max = Math.max(...rows.map((r) => r[key]));
    const baseline = rows.find((r) => r.server === "Vector2API 1.0.0")!;
    const fmt = (n: number) =>
      n.toLocaleString("en-US", {
        minimumFractionDigits: key === "latency" ? 2 : 0,
      });
    document.querySelector(".unit span")!.textContent = units[key];
    document.querySelector(".unit strong")!.textContent =
      key === "rate" ? "↑ Larger is better" : "↓ Smaller is better";
    bars.replaceChildren();
    for (const r of rows) {
      const row = document.createElement("div"),
        name = document.createElement("span"),
        track = document.createElement("div"),
        fill = document.createElement("i"),
        value = document.createElement("b");
      row.className = "row";
      name.textContent = r.server;
      value.textContent = fmt(r[key]);
      fill.style.width = (r[key] / max) * 100 + "%";
      track.append(fill);
      row.append(name, track, value);
      bars.append(row);
    }
    document.querySelector<HTMLElement>("#lock")!.hidden = !rows.some((r) =>
      r.server.includes("matching"),
    );
    const target =
      key === "rate"
        ? "More than " + fmt(baseline.rate) + " requests/s"
        : key === "memory"
          ? "At most " + fmt(baseline.memory) + " MB"
          : "At most " + fmt(baseline.latency) + " ms P99";
    document.querySelector("#target")!.textContent =
      "2.0.0 target · " + target + " · Awaiting measurement";
  }
  for (const field of [work, metric, load]) field.onchange = draw;
  draw();
}
