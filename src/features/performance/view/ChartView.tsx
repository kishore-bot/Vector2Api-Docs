import { ChartNoAxesColumn, ArrowUpRight } from "lucide-react";
import { results } from "../model/measurements";
export function ChartView({ home = false }: { home?: boolean }) {
  return (
    <section className="chart">
      <div className="kicker">
        <ChartNoAxesColumn /> Benchmark explorer
      </div>
      <h2>Todo API performance</h2>
      <p>Vector2API 1.0.0 baseline · HTTP/1.1 over TLS · PostgreSQL 18.7</p>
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
          {results
            .filter((r) => r.load === "1-32" && r.work === "One task")
            .map((r) => (
              <div className="row" key={r.server}>
                <span>{r.server}</span>
                <div>
                  <i style={{ width: (r.rate / 28770) * 100 + "%" }} />
                </div>
                <b>{r.rate.toLocaleString("en-US")}</b>
              </div>
            ))}
        </div>
        <p id="lock" hidden>
          Write locking differs. Compare the matching-lock row for the same
          tenant-wide lock used by the other servers.
        </p>
        <div id="target" role="status">
          2.0.0 target · Beat the 1.0.0 baseline. No comparable measurement yet.
        </div>
      </div>
      <div className="plotnote">
        WSL2 · Median of three rounds · 26 Dec 2026{" "}
        {home && (
          <a href="performance.html">
            Test conditions <ArrowUpRight />
          </a>
        )}
      </div>
    </section>
  );
}
