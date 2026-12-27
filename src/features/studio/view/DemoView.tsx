import { Play, Terminal } from "lucide-react";
export function DemoView() {
  return (
    <div className="sim">
      <div className="simtitle">
        <Terminal /> Vector Studio <small>Simulation</small>
      </div>
      <form id="demo">
        <label>
          Route
          <select id="route">
            <option value="get">GET /orders/&#123;id&#125;</option>
            <option value="list">GET /orders/recent</option>
          </select>
        </label>
        <label id="param">
          Order ID
          <input id="order" type="number" required defaultValue="1" />
        </label>
        <button>
          <Play /> Send
        </button>
      </form>
      <div className="answer" aria-live="polite">
        <strong>Response</strong>
        <pre>Send a request for order 1, then try 2.</pre>
      </div>
    </div>
  );
}
