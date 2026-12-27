/** What the docs server tells the page while an answer is made, one JSON object on each line. */

export type Guide = { title: string; section: string; url: string };
/** `again`: the text so far goes, because it held a name that is not in the guides. */
export type Stage = "search" | "think" | "write" | "check" | "again";
export type Event =
  | { type: "stage"; stage: Stage; guides?: Guide[] }
  | { type: "text"; text: string }
  /** `text`: the whole answer. `cut`: the model stopped before its end. */
  | { type: "done"; text: string; guides: Guide[]; cut: boolean }
  /** `after`: seconds until it makes sense to ask again. */
  | { type: "error"; error: string; after?: number };

/** One question and its answer, from earlier in the same talk. */
export type Turn = { question: string; answer: string };
export type Question = { page: string; question: string; code: string; history: Turn[] };

export const LIMITS = { question: 1600, code: 12000, turns: 3, turn: 4000 };

/** Splits what arrives into lines. A line may come in several parts, and a letter too. */
export async function* lines(body: ReadableStream<Uint8Array>) {
  const decoder = new TextDecoder();
  const reader = body.getReader();
  let rest = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      rest += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const parts = rest.split(/\r?\n/);
      rest = done ? "" : parts.pop()!;
      yield* parts;
      if (done) return;
    }
  } finally {
    // Also when nobody reads on: the other side then stops its work.
    await reader.cancel().catch(() => {});
  }
}
