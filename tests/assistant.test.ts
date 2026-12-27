// The server side of Ask Vecto, against made-up providers.
import { afterEach, beforeEach, expect, test } from "bun:test";
import { type Event, lines } from "../src/features/assistant/model/events";
import { ask, TIMES } from "../src/features/assistant/server/ask";
import { guidesOf, piece } from "../src/features/assistant/server/pieces";

const NAMES = ["AI_PROVIDER", "AI_MODEL", "AI_ENDPOINT", "AI_API_KEY", "GEMINI_API_KEY"];
const saved = Object.fromEntries(NAMES.map((n) => [n, process.env[n]]));
const real = globalThis.fetch;
const times = { ...TIMES };
let sent: { url: string; options: RequestInit }[] = [];
let clock = Date.now();
const now = Date.now;

beforeEach(() => {
  for (const n of NAMES) delete process.env[n];
  Object.assign(process.env, {
    AI_PROVIDER: "compatible", AI_MODEL: "test-model", AI_ENDPOINT: "http://localhost:1234/v1/chat/completions",
  });
  sent = [];
  // Each test has a minute of its own.
  clock += 120_000;
  Date.now = () => clock;
});
afterEach(() => {
  globalThis.fetch = real;
  Date.now = now;
  Object.assign(TIMES, times);
  for (const n of NAMES) if (saved[n] === undefined) delete process.env[n]; else process.env[n] = saved[n];
});

const question = (more = {}, headers = {}, signal?: AbortSignal) =>
  new Request("http://localhost:3000/api/ask", {
    method: "POST",
    headers: { host: "localhost:3000", origin: "http://localhost:3000", "content-type": "application/json", ...headers },
    body: JSON.stringify({ page: "database.html", question: "How do I use a database model?", code: "", ...more }),
    signal,
  });
function provider(give: (signal: AbortSignal) => Response | Promise<Response>) {
  globalThis.fetch = (async (url: unknown, options: RequestInit) => {
    sent.push({ url: String(url), options });
    return give(options.signal!);
  }) as unknown as typeof fetch;
}
const sse = (...data: unknown[]) =>
  new Response(data.map((d) => `data: ${typeof d === "string" ? d : JSON.stringify(d)}\n\n`).join(""), {
    headers: { "content-type": "text/event-stream" },
  });
const word = (content: string, finish_reason: string | null = null) => ({ choices: [{ delta: { content }, finish_reason }] });
async function events(response: Response) {
  const found: Event[] = [];
  for await (const line of lines(response.body!)) if (line.trim()) found.push(JSON.parse(line));
  return found;
}
const last = (all: Event[]) => all.at(-1) as any;

test("the answer comes word by word, with its stages", async () => {
  process.env.AI_API_KEY = "sample";
  process.env.GEMINI_API_KEY = "unrelated";
  provider(() => sse(word("Use "), word("`Model`."), word("", "stop"), "[DONE]"));
  const all = await events(await ask(question({ history: [{ question: "a", answer: "b" }] })));
  expect(all.map((e) => (e.type === "stage" ? e.stage : e.type))).toEqual(["search", "think", "write", "text", "text", "done"]);
  expect(last(all)).toMatchObject({ text: "Use `Model`.", cut: false });
  expect(last(all).guides.some((g: any) => g.url.startsWith("database.html"))).toBe(true);
  const call = JSON.stringify(sent[0]);
  expect(call).toContain("Bearer sample");
  expect(call).not.toContain("unrelated");
  const body = JSON.parse(String(sent[0].options.body));
  expect(body.stream).toBe(true);
  expect(JSON.parse(body.messages[1].content).history).toEqual([{ question: "a", answer: "b" }]);
});

test("Gemini streams too, and its thoughts are not shown", async () => {
  process.env.AI_PROVIDER = "gemini";
  process.env.GEMINI_API_KEY = "fake-test-key";
  provider(() =>
    sse(
      { candidates: [{ content: { parts: [{ text: "hidden", thought: true }] } }] },
      { candidates: [{ content: { parts: [{ text: "Hello" }] }, finishReason: "STOP" }] },
    ),
  );
  expect(last(await events(await ask(question())))).toMatchObject({ type: "done", text: "Hello", cut: false });
  expect(sent[0].url).toContain(":streamGenerateContent?alt=sse");
  expect(String(sent[0].options.body)).not.toContain("fake-test-key");
});

test("the agent says what it does, may begin again, and has the last word", async () => {
  const link = { title: "Handlers", section: "", url: "handlers.html" };
  provider(() =>
    sse(
      { vecto: { stage: "think", guides: [link, { ...link, url: "https://evil.example/a.html" }] } },
      word("wrong"), { vecto: { stage: "check" } }, { vecto: { stage: "again" } },
      word("right"), { vecto: { stage: "check" } }, { vecto: { answer: "right, checked" } }, "[DONE]",
    ),
  );
  const all = await events(await ask(question()));
  expect(all.map((e) => (e.type === "stage" ? e.stage : e.type))).toEqual(
    ["search", "think", "think", "write", "text", "check", "again", "write", "text", "check", "done"]);
  expect(last(all)).toEqual({ type: "done", text: "right, checked", guides: [link], cut: false });
});

test("a service that does not stream works as well", async () => {
  provider(() => Response.json({ choices: [{ message: { content: "All at once" }, finish_reason: "stop" }] }));
  expect(last(await events(await ask(question())))).toMatchObject({ type: "done", text: "All at once" });
});

test("a cut answer is kept and says so", async () => {
  provider(() => sse(word("Half an"), word("", "length")));
  expect(last(await events(await ask(question())))).toMatchObject({ type: "done", text: "Half an", cut: true });
  provider(() => sse(word("No end")));
  expect(last(await events(await ask(question())))).toMatchObject({ type: "done", text: "No end", cut: true });
});

test("each fault has its own words, and nothing of the provider's", async () => {
  const fault = async (give: () => Response | Promise<Response>) => {
    clock += 120_000;
    provider(give);
    const end = last(await events(await ask(question())));
    expect(end.type).toBe("error");
    expect(end.error).not.toContain("private");
    return end;
  };
  const status = (code: number) => () => new Response("private text", { status: code });
  expect((await fault(status(401))).error).toContain("API key");
  expect((await fault(status(404))).error).toContain("test-model");
  expect(await fault(status(429))).toMatchObject({ after: 30 });
  expect((await fault(status(500))).error).toContain("500");
  expect((await fault(() => sse("[DONE]"))).error).toContain("no answer");
  expect((await fault(() => sse(word("x", "content_filter")))).error).toContain("refused this question");
  expect((await fault(() => sse("{private"))).error).toContain("not understood");
  expect((await fault(() => Promise.reject(Error("private")))).error).toContain("Nothing answers at localhost:1234");
  expect((await fault(() => sse({ vecto: { error: "Our own words" } }))).error).toBe("Our own words");
  process.env.AI_ENDPOINT = "https://far.example/v1";
  expect((await fault(() => Promise.reject(Error("private")))).error).toContain("connection");
});

const silent = (signal: AbortSignal) =>
  new Response(
    new ReadableStream({
      start(out) {
        out.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(word("Begin"))}\n\n`));
        signal.addEventListener("abort", () => out.error(signal.reason));
      },
    }),
    { headers: { "content-type": "text/event-stream" } },
  );

test("a provider that goes silent is given up, with signs of life until then", async () => {
  Object.assign(TIMES, { next: 120, alive: 25 });
  provider(silent);
  const text = await (await ask(question())).text();
  expect(text.split("\n").filter((l) => !l).length).toBeGreaterThan(2);
  expect(text).toContain("took too long");
});

test("Stop ends the call to the provider and frees the place", async () => {
  let stopped = 0;
  provider((signal) => {
    signal.addEventListener("abort", () => stopped++);
    return silent(signal);
  });
  for (let i = 0; i < 4; i++) {
    const response = await ask(question());
    expect(response.status).toBe(200);
    const reader = response.body!.getReader();
    await reader.read();
    await reader.cancel();
    await Bun.sleep(5);
  }
  expect(stopped).toBe(4);
});

test("two at once, ten in a minute, and when to come back", async () => {
  provider(silent);
  const open = [await ask(question()), await ask(question())];
  const third = await ask(question());
  expect(third.status).toBe(429);
  expect((await third.json()).after).toBe(5);
  for (const one of open) await one.body!.cancel();
  await Bun.sleep(5);
  provider(() => sse(word("ok", "stop")));
  for (let i = 0; i < 8; i++) await events(await ask(question()));
  clock += 20_000;
  const eleventh = await ask(question());
  expect(eleventh.status).toBe(429);
  expect((await eleventh.json()).after).toBe(40);
});

test("what is not a question of this page is refused before anything is sent", async () => {
  provider(() => sse(word("no")));
  const status = async (request: Request) => (await ask(request)).status;
  expect(await status(question({}, { origin: "http://other.test" }))).toBe(403);
  expect(await status(question({}, { host: "evil.example", origin: "http://evil.example" }))).toBe(403);
  expect(await status(question({}, { "content-type": "text/plain" }))).toBe(400);
  for (const bad of [
    { question: " " }, { question: "x".repeat(1601) }, { code: "x".repeat(12001) }, { page: "../a" }, { code: 1 },
    { history: "x" }, { history: Array(4).fill({ question: "a", answer: "b" }) }, { history: [{ question: "a" }] }, { history: [null] },
  ])
    expect(await status(question(bad))).toBe(400);
  process.env.AI_ENDPOINT = "http://example.com/v1/chat/completions";
  expect(await status(question())).toBe(503);
  expect(sent).toEqual([]);
});

test("only links to our own pages", () => {
  const good = { title: "Database", section: "Children", url: "database.html#children" };
  expect(guidesOf([{ ...good, body: "x" }, { ...good, url: "javascript:alert(1)" }, { ...good, url: "//evil.example/a.html" }, null])).toEqual([good]);
  expect(guidesOf(undefined)).toBeUndefined();
  expect(piece({ vecto: { stage: "evil", error: "x".repeat(999) } }, true)).toMatchObject({ stage: undefined, error: "x".repeat(300) });
  for (const odd of [null, 1, "x", [], {}, { choices: [] }, { candidates: [{ content: { parts: "x" } }] }]) {
    expect(piece(odd, true).text).toBeUndefined();
    expect(piece(odd, false).text).toBeUndefined();
  }
});

test("a line may arrive in pieces, also in the middle of a letter", async () => {
  const bytes = new TextEncoder().encode("één\r\ntwo\nlast");
  const body = new ReadableStream<Uint8Array>({
    start(out) {
      for (const byte of bytes) out.enqueue(Uint8Array.of(byte));
      out.close();
    },
  });
  const found: string[] = [];
  for await (const line of lines(body)) found.push(line);
  expect(found).toEqual(["één", "two", "last"]);
});
