import { type Event, lines, type Question } from "./events";

export type Status = { ready: boolean; label: string; model: string };
const STATUS_MS = 6000;

/** `null`: the page was opened as a file, so there is no server to ask. */
export async function status(): Promise<Status | null> {
  if (location.protocol === "file:") return null;
  const response = await fetch("/api/status", {
    signal: AbortSignal.timeout(STATUS_MS),
  });
  if (!response.ok) throw Error("status " + response.status);
  return response.json();
}

/** Tells `on` what happens until the answer is there. Throws when the line is cut, or `signal` stops it. */
export async function ask(
  question: Question,
  on: (event: Event) => void,
  signal: AbortSignal,
): Promise<void> {
  const response = await fetch("/api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(question),
    signal,
  });
  if (!response.ok || !response.body) {
    const { error, after } = await response.json();
    return on({ type: "error", error, after });
  }
  for await (const line of lines(response.body)) {
    if (!line.trim()) continue; // a sign of life
    const event = JSON.parse(line) as Event;
    on(event);
    if (event.type === "done" || event.type === "error") return;
  }
  throw Error("The answer has no end.");
}
