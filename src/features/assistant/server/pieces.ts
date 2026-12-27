import { type Guide, lines, type Stage } from "../model/events";

/** What one message of a provider says. A provider sends many of them for one answer. */
export type Piece = {
  text?: string;
  /** The answer is complete, or was cut off, or was refused. */
  end?: "complete" | "cut" | "refused";
  /** Only our own agent sends these. */
  stage?: Stage;
  guides?: Guide[];
  answer?: string;
  error?: string;
};

const STAGES: string[] = ["search", "think", "write", "check", "again"] satisfies Stage[];

/** The guides that an agent says it used. Only links to our own pages. */
export function guidesOf(given: unknown): Guide[] | undefined {
  if (!Array.isArray(given)) return undefined;
  return given
    .filter(
      (one) =>
        typeof one?.title === "string" &&
        typeof one.section === "string" &&
        typeof one.url === "string" &&
        /^[\w-]+\.html(#[\w-]+)?$/.test(one.url),
    )
    .slice(0, 8)
    .map(({ title, section, url }) => ({ title, section, url }));
}

/** Reads one message. The two kinds of service have different shapes, and nothing in them is trusted. */
export function piece(data: any, compatible: boolean): Piece {
  if (compatible) {
    const own = data?.vecto;
    if (own)
      return {
        stage: STAGES.includes(own.stage) ? own.stage : undefined,
        guides: guidesOf(own.guides),
        answer: typeof own.answer === "string" ? own.answer : undefined,
        error: typeof own.error === "string" ? own.error.slice(0, 300) : undefined,
      };
    const choice = data?.choices?.[0];
    // `message`: a service that does not stream gives all of it at once.
    const text = choice?.delta?.content ?? choice?.message?.content;
    const why = choice?.finish_reason;
    return {
      text: typeof text === "string" ? text : undefined,
      end: why === "length" ? "cut" : why === "content_filter" ? "refused" : why ? "complete" : undefined,
    };
  }
  const candidate = data?.candidates?.[0];
  const parts: unknown[] = Array.isArray(candidate?.content?.parts) ? candidate.content.parts : [];
  const text = parts
    .map((part: any) => (typeof part?.text === "string" && !part.thought ? part.text : ""))
    .join("");
  const why = candidate?.finishReason;
  const refused = data?.promptFeedback?.blockReason || (why && why !== "STOP" && why !== "MAX_TOKENS");
  return {
    text: text || undefined,
    end: refused ? "refused" : why === "MAX_TOKENS" ? "cut" : why ? "complete" : undefined,
  };
}

/** The sign of most services that nothing more comes. */
export const DONE = Symbol("done");

/** The messages of a response: server-sent events, or one JSON object from a service that does not stream. */
export async function* messages(response: Response): AsyncGenerator<unknown> {
  if (!response.headers.get("content-type")?.includes("text/event-stream")) {
    yield await response.json();
    return;
  }
  if (!response.body) return;
  for await (const line of lines(response.body)) {
    if (!line.startsWith("data:")) continue;
    const data = line.slice(5).trim();
    if (data === "[DONE]") return void (yield DONE);
    if (data) yield JSON.parse(data);
  }
}
