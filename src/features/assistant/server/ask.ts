import { type Event, type Guide, LIMITS, type Question } from "../model/events";
import { unknown } from "../../../core/names";
import { allGuides, basics, context } from "./context";
import { payload } from "./payload";
import { DONE, messages, piece } from "./pieces";
import { type Provider, provider } from "./provider";

/** How long the page waits: for the first word, between two words, for all of it, and between two signs of life. */
export const TIMES = { first: 120_000, next: 60_000, all: 300_000, alive: 10_000 };
/** Where the server runs decides who may ask, where the guides are, and how much one answer may cost. */
export type Place = {
  /** The refusal, or undefined when this request may ask. */
  refuse(req: Request): { error: string; status: number; after?: number } | undefined;
  /** The text of `search.js`. */
  read(req: Request): Promise<string>;
  /** The most tokens of an answer. Undefined: the provider decides. */
  most?: number;
  /** Without a guide about the question the provider is not asked. */
  onlyGuides?: boolean;
};

/** The docs server on the own computer: nobody else may ask. */
const here: Place = {
  refuse(req) {
    const host = req.headers.get("host") || "";
    const own = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) && req.headers.get("origin") === "http://" + host;
    return own ? undefined : { error: "Use the local docs server.", status: 403 };
  },
  read: () => Bun.file("dist/search.js").text(),
};
const NOTHING = "The guides do not say anything about that. Ask about Vector2API, for example about routes, the database or login.";
const PER_MINUTE = 10;
const AT_ONCE = 2;
const recent: number[] = [];
let active = 0;

function fail(error: string, status: number, after?: number) {
  return Response.json(
    { error, after },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

/** `POST /api/ask`, with limits. Answers with one `Event` on each line. */
export async function ask(req: Request, place: Place = here): Promise<Response> {
  const no = place.refuse(req);
  if (no) return fail(no.error, no.status, no.after);
  if (
    req.method !== "POST" ||
    req.headers.get("content-type") !== "application/json"
  )
    return fail("Send a JSON question.", 400);
  const service = provider();
  if (!service.ready)
    return fail("Configure your AI provider in Start-AI.cmd.", 503);
  const data = question(await req.json().catch(() => null));
  if (!data) return fail("Check the question and code length.", 400);
  if (active >= AT_ONCE)
    return fail("Vecto is answering two questions already. Wait for one of them.", 429, 5);
  const now = Date.now();
  while (recent.length && now - recent[0] > 60_000) recent.shift();
  if (recent.length >= PER_MINUTE)
    return fail(
      `At most ${PER_MINUTE} questions in a minute.`,
      429,
      Math.ceil((60_000 - (now - recent[0])) / 1000),
    );
  recent.push(now);
  active++;

  // The reader pressed Stop, closed the page or lost the line: the provider is told to stop too.
  const stop = new AbortController();
  req.signal.addEventListener("abort", () => stop.abort());
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(out) {
      const write = (text: string) => {
        try {
          out.enqueue(encoder.encode(text));
        } catch {
          stop.abort(); // nobody reads any more
        }
      };
      const alive = setInterval(() => write("\n"), TIMES.alive);
      void answer(service, data, place, req, (event) => write(JSON.stringify(event) + "\n"), stop).finally(() => {
        clearInterval(alive);
        active--;
        try {
          out.close();
        } catch {
          // closed by the reader
        }
      });
    },
    cancel: () => stop.abort(),
  });
  return new Response(body, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/** The question of the page, or undefined when it is not one. */
function question(data: any): Question | undefined {
  const text = (value: unknown, most: number): value is string =>
    typeof value === "string" && value.length <= most;
  const history = data?.history ?? [];
  if (
    !text(data?.question, LIMITS.question) ||
    !data.question.trim() ||
    !text(data.page, 100) ||
    !/^[\w-]+\.html$/.test(data.page) ||
    !text(data.code, LIMITS.code) ||
    !Array.isArray(history) ||
    history.length > LIMITS.turns ||
    !history.every((t) => text(t?.question, LIMITS.question) && text(t.answer, LIMITS.turn))
  )
    return undefined;
  return {
    page: data.page,
    question: data.question,
    code: data.code,
    history: history.map((t) => ({ question: t.question, answer: t.answer })),
  };
}

/** Asks the provider and tells `on` what happens. It ends with one `done` or one `error`, and never throws. */
async function answer(
  service: Provider,
  data: Question,
  place: Place,
  req: Request,
  on: (event: Event) => void,
  stop: AbortController,
) {
  const began = Date.now();
  let late = false;
  const giveUp = () => ((late = true), stop.abort());
  const whole = setTimeout(giveUp, TIMES.all);
  let quiet = setTimeout(giveUp, TIMES.first);
  const wait = (time: number) => {
    clearTimeout(quiet);
    quiet = setTimeout(giveUp, time);
  };
  try {
    on({ type: "stage", stage: "search" });
    const found = await context(
      data.question,
      data.page === "index.html" ? "start.html" : data.page,
      () => place.read(req),
      data.history.at(-1)?.question,
    );
    if (place.onlyGuides && !found.length) return on({ type: "done", text: NOTHING, guides: [], cut: false });
    const guides: Guide[] = found.map(({ title, section, url }) => ({ title, section, url }));
    on({ type: "stage", stage: "think", guides });
    const asked = { ...data, guides: found, basics: basics(found) };
    let said = await round(service, payload(service, asked, place.most), guides, on, stop, wait);
    let made = said ? invented(said) : [];
    // Once more, only when the answer uses a name that does not exist and there is time.
    if (said && made.length && Date.now() - began < TIMES.all / 2) {
      on({ type: "stage", stage: "again", guides });
      wait(TIMES.first);
      const again = { answer: said.text, unknown: made };
      said = await round(service, payload(service, { ...asked, again }, place.most), guides, on, stop, wait);
      made = said ? invented(said) : [];
    }
    if (!said) return;
    const note = made.length
      ? `\n\nPlease check: ${made.map((name) => "`" + name + "`").join(", ")} is not in the guides of 2.0.`
      : "";
    // No sign of an end: the line to the provider was cut.
    on({ type: "done", text: said.text + note, guides: said.guides, cut: said.end !== "complete" });
  } catch (wrong) {
    if (stop.signal.aborted && !late) return; // nobody waits for it
    on({ type: "error", error: late ? "The model took too long. Ask again, or ask a shorter question." : unreachable(wrong, service) });
  } finally {
    clearTimeout(whole);
    clearTimeout(quiet);
  }
}

type Said = { text: string; end?: "complete" | "cut" | "refused"; guides: Guide[]; checked: boolean };

/** The agent has checked its own answer; a cut one has half names. */
const invented = (said: Said) => (said.checked || said.end !== "complete" ? [] : unknown(said.text, allGuides()));

/** One call to the provider. Undefined: `on` was told the error. */
async function round(
  service: Provider,
  call: ReturnType<typeof payload>,
  guides: Guide[],
  on: (event: Event) => void,
  stop: AbortController,
  wait: (time: number) => void,
): Promise<Said | undefined> {
  const response = await fetch(call.url, {
    method: "POST",
    headers: call.headers,
    redirect: "error",
    signal: stop.signal,
    body: call.body,
  });
  if (!response.ok) {
    void response.body?.cancel().catch(() => {});
    return void on({ type: "error", ...refusal(response.status, service) });
  }
  const said: Said = { text: "", guides, checked: false };
  let writes = false;
  for await (const message of messages(response)) {
    wait(TIMES.next);
    if (message === DONE) {
      said.end ??= "complete";
      break;
    }
    const one = piece(message, service.kind === "compatible");
    if (one.error) return void on({ type: "error", error: one.error });
    if (one.guides) said.guides = one.guides;
    if (one.stage) {
      // An agent that thinks says so again and again: the page needs it once.
      if (one.stage === "again") said.text = "";
      writes = false;
      on({ type: "stage", stage: one.stage, guides: one.guides });
    }
    if (one.text) {
      if (!writes) on({ type: "stage", stage: "write" });
      writes = true;
      said.text += one.text;
      on({ type: "text", text: one.text });
    }
    // The agent gives its whole answer at the end: its check may have changed it.
    if (one.answer !== undefined) {
      said.text = one.answer;
      said.end = "complete";
      said.checked = true;
    }
    said.end = one.end ?? said.end;
  }
  said.text = said.text.trim();
  if (said.end === "refused")
    return void on({ type: "error", error: "The model refused this question. Ask it in another way." });
  if (!said.text)
    return void on({ type: "error", error: "The model gave no answer. Ask again, or ask a shorter question." });
  return said;
}

function refusal(status: number, { model, label }: Provider): { error: string; after?: number } {
  if (status === 429) return { error: `The limit at ${label} is reached.`, after: 30 };
  if (status === 401 || status === 403)
    return { error: `${label} refused the API key. Check it and start the server again.` };
  if (status === 404) return { error: `${label} does not know the model ${model}. Check the address and the model ID.` };
  if (status === 400 || status === 413 || status === 422)
    return { error: `${label} refused the request. Check the model ID, or ask a shorter question.` };
  return { error: `${label} has a problem (${status}). Ask again in a moment.`, after: 5 };
}

function unreachable(wrong: unknown, { label, endpoint }: Provider): string {
  // A message that is not JSON, or a service that is not running.
  if (wrong instanceof SyntaxError) return `${label} answered in a form that is not understood. Check the address.`;
  const local = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])/.test(endpoint);
  return local
    ? `Nothing answers at ${label}. Start the agent or your local model, then ask again.`
    : `${label} cannot be reached. Check your connection and ask again.`;
}
