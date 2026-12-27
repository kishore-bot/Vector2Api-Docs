import { state } from "../../../core/state";
import { results } from "../model/measurements";

const units = {
  rate: "Requests per second",
  latency: "P99 latency in milliseconds",
  memory: "Server memory in MB",
};
/** The reads that were slow in this run and are corrected since. */
const READS = ["One task", "List of 20"];
export type Metric = keyof typeof units;
export type Choice = { load: string; work: string; metric: Metric };

/** Everything that the chart shows for one choice. */
export function chart(choice: Choice) {
  const { load, metric } = choice;
  const set = results.filter((r) => r.load === load);
  const works = new Set(set.map((r) => r.work));
  // Not every kind of work was measured under every load.
  const work = works.has(choice.work) ? choice.work : set[0].work;
  const rows = set.filter((r) => r.work === work);
  const max = Math.max(...rows.map((r) => r[metric]));
  const of = (server: string) => rows.find((r) => r.server === server)!;
  const [now, before] = [of("Vector2API 2.0"), of("Vector2API 1.0.0")];
  const text = (n: number) =>
    n.toLocaleString("en-US", {
      minimumFractionDigits: metric === "latency" ? 2 : 0,
    });
  const better =
    metric === "rate" ? now.rate > before.rate : now[metric] < before[metric];
  const same = now[metric] === before[metric];
  const corrected = READS.includes(work) && metric !== "memory";
  return {
    work,
    works,
    unit: units[metric],
    hint: metric === "rate" ? "↑ Larger is better" : "↓ Smaller is better",
    rows: rows.map((r) => ({
      server: r.server,
      value: text(r[metric]),
      width: (r[metric] / max) * 100 + "%",
    })),
    locksDiffer: rows.some((r) => r.server.includes("matching")),
    /** 2.0 against 1.0.0, also where it loses. */
    against:
      `2.0: ${text(now[metric])} · 1.0.0: ${text(before[metric])} · ` +
      (same ? "the same" : better ? "2.0 is better here" : "1.0.0 is better here") +
      (corrected ? ". This read was corrected after the test" : ""),
  };
}

export class ChartViewModel {
  readonly shown;
  constructor(private choice: Choice) {
    this.shown = state(chart(choice));
  }
  choose(change: Partial<Choice>) {
    const shown = chart({ ...this.choice, ...change });
    this.choice = { ...this.choice, ...change, work: shown.work };
    this.shown.value = shown;
  }
}
