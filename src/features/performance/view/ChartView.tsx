import { ChartNoAxesColumn, ArrowUpRight } from "lucide-react";
import { results } from "../model/measurements";
import { chart } from "../viewmodel/chart";

/** What stands there before the script runs. */
const first = chart({ load: "1-32", work: "One task", metric: "rate" });

export function ChartView({ home = false }: { home?: boolean }) {
  return (
    <section className="chart">
      <div className="kicker">
        <ChartNoAxesColumn /> Benchmark explorer
      </div>
      <h2>Todo API performance</h2>
      <p>Vector2API 2.0 and 1.0.0 beside four other servers</p>
      <div className="plot">
        <div className="options">
          <label>
            Workload
            <select id="work">
              {[...new Set(results.map((r) => r.work))].map((w) => (
                <option key={w}>{w}</option>
              ))}
            </select>
          </label>
          <label>
            Server load
            <select id="load">
              <option value="1-32">1 CPU · 32 clients</option>
              <option value="4-32">4 CPUs · 32 clients</option>
              <option value="1-1">1 CPU · 1 client</option>
            </select>
          </label>
          <label>
            Metric
            <select id="metric">
              <option value="rate">Throughput</option>
              <option value="latency">P99 latency</option>
              <option value="memory">Memory</option>
            </select>
          </label>
        </div>
        <div className="unit" aria-live="polite">
          <span>Requests per second</span><strong>↑ Larger is better</strong>
        </div>
        <div id="bars">
          {first.rows.map((r) => (
            <div className="row" key={r.server}>
              <span>{r.server}</span>
              <div>
                <i style={{ width: r.width }} />
              </div>
              <b>{r.value}</b>
            </div>
          ))}
        </div>
        <p id="lock" hidden>
          Write locking differs. Only the rows "matching lock" use the same
          tenant-wide lock as the other servers.
        </p>
        <div id="target" role="status">
          {first.against}
        </div>
      </div>
      <div className="plotnote">
        WSL2 · Median of three rounds · 27 Dec 2026{" "}
        {home && (
          <a href="performance.html">
            Test conditions <ArrowUpRight />
          </a>
        )}
      </div>
    </section>
  );
}
