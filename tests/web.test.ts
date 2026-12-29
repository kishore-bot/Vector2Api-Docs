// Ask Vecto on Vercel: the built functions of api/, against a made-up NVIDIA.
import { afterEach, beforeEach, expect, test } from "bun:test";
import { type Event, lines } from "../src/features/assistant/model/events";

const { POST } = (await import("../api/ask.js" as string)) as { POST(req: Request): Promise<Response> };
const { GET } = (await import("../api/status.js" as string)) as { GET(): Response };
const KEY = "nvapi-not-a-real-key";
const NAMES = ["ASK_AI", "AI_PROVIDER", "NVIDIA_API_KEY", "NVIDIA_MODEL", "GEMINI_API_KEY", "SITE_HOST", "VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL"];
const saved = Object.fromEntries(NAMES.map((name) => [name, process.env[name]]));
const real = globalThis.fetch;
const now = Date.now;
let clock = now();
let calls: { url: string; body: any; headers: Record<string, string> }[] = [];

beforeEach(() => {
  for (const name of NAMES) delete process.env[name];
  Object.assign(process.env, { NVIDIA_API_KEY: KEY, VERCEL_PROJECT_PRODUCTION_URL: "docs.example.com" });
  calls = [];
  clock += 120_000;
  Date.now = () => clock;
  globalThis.fetch = (async (url: unknown, options: any) => {
    if (String(url) === "https://docs.example.com/search.js") return new Response(Bun.file("dist/search.js"));
    calls.push({ url: String(url), body: JSON.parse(options.body), headers: options.headers });
    const say = (content: string, end?: string) => `data: ${JSON.stringify({ choices: [{ delta: { content }, finish_reason: end }] })}\n\n`;
    return new Response(say("Use ") + say("`@query`.", "stop") + "data: [DONE]\n\n", { headers: { "content-type": "text/event-stream" } });
  }) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = real;
  Date.now = now;
  for (const name of NAMES) if (saved[name] === undefined) delete process.env[name]; else process.env[name] = saved[name];
});

const question = (headers = {}, more = {}) =>
  new Request("https://docs.example.com/api/ask", {
    method: "POST",
    headers: { origin: "https://docs.example.com", "content-type": "application/json", "x-real-ip": "192.0.2." + (clock % 250), ...headers },
    body: JSON.stringify({ page: "database.html", question: "How do I use a database model?", code: "", history: [], ...more }),
  });
async function events(response: Response): Promise<Event[]> {
  const all: Event[] = [];
  for await (const line of lines(response.body!)) if (line.trim()) all.push(JSON.parse(line));
  return all;
}

test("one key is enough: Nemotron answers in pieces, without thinking and with a limit", async () => {
  const all = await events(await POST(question()));
  expect(all.at(-1)).toMatchObject({ type: "done", text: "Use `@query`.", cut: false });
  expect(calls).toHaveLength(1);
  expect(calls[0]!.url).toBe("https://integrate.api.nvidia.com/v1/chat/completions");
  expect(calls[0]!.headers.Authorization).toBe("Bearer " + KEY);
  expect(calls[0]!.body).toMatchObject({ max_tokens: 4096, stream: true, chat_template_kwargs: { enable_thinking: false } });
});

test("a Gemini key is enough too, and it goes only to Google", async () => {
  delete process.env.NVIDIA_API_KEY;
  process.env.GEMINI_API_KEY = "gemini-not-a-real-key";
  const other = globalThis.fetch;
  globalThis.fetch = (async (url: unknown, options: any) => {
    if (!String(url).startsWith("https://generativelanguage.googleapis.com/")) return other(url as string, options);
    calls.push({ url: String(url), body: JSON.parse(options.body), headers: options.headers });
    return new Response(`data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: "Use `@query`." }] }, finishReason: "STOP" }] })}\n\n`, { headers: { "content-type": "text/event-stream" } });
  }) as typeof fetch;
  const all = await events(await POST(question()));
  expect(all.at(-1)).toMatchObject({ type: "done", text: "Use `@query`.", cut: false });
  expect(calls.map((call) => new URL(call.url).host)).toEqual(["generativelanguage.googleapis.com"]);
  expect(calls[0]!.url).not.toContain("not-a-real-key");
  expect(calls[0]!.headers["x-goog-api-key"]).toBe("gemini-not-a-real-key");
  expect(calls[0]!.body.generationConfig.maxOutputTokens).toBe(4096);
  expect(JSON.stringify(all) + (await GET().text())).not.toContain("not-a-real-key");
});

test("the key never goes to the page", async () => {
  const said = JSON.stringify(await events(await POST(question()))) + (await GET().text());
  expect(said).toContain("NVIDIA");
  expect(said).not.toContain(KEY);
});

test("another website, and a program that names no website, may not ask", async () => {
  expect((await POST(question({ origin: "https://evil.example" }))).status).toBe(403);
  expect((await POST(question({ origin: "http://docs.example.com" }))).status).toBe(403);
  const none = question();
  none.headers.delete("origin");
  expect((await POST(none)).status).toBe(403);
  expect(calls).toHaveLength(0);
});

test("one reader asks five times in a minute, another one still may", async () => {
  for (let i = 0; i < 5; i++) expect((await events(await POST(question({ "x-real-ip": "198.51.100.1" })))).at(-1)?.type).toBe("done");
  const sixth = await POST(question({ "x-real-ip": "198.51.100.1" }));
  expect([sixth.status, (await sixth.json()).after > 0]).toEqual([429, true]);
  expect((await POST(question({ "x-real-ip": "198.51.100.2" }))).status).toBe(200);
});

test("a question about something else costs nothing", async () => {
  const all = await events(await POST(question({}, { question: "qzxv wwkkj" })));
  expect(all.at(-1)).toMatchObject({ type: "done", guides: [] });
  expect(calls).toHaveLength(0);
});

test("hidden, it answers nobody and asks nobody, even with a key", async () => {
  process.env.ASK_AI = "off";
  expect(await GET().json()).toEqual({ ready: false, label: "", model: "" });
  expect((await POST(question())).status).toBe(404);
  expect(calls).toHaveLength(0);
});

test("without a key the chat says that it is not connected", async () => {
  delete process.env.NVIDIA_API_KEY;
  expect(await GET().json()).toMatchObject({ ready: false });
  expect((await POST(question())).status).toBe(503);
});

/** The provider gives these answers one after the other. */
function says(...answers: string[]) {
  const other = globalThis.fetch;
  globalThis.fetch = (async (url: unknown, options: any) => {
    if (String(url).endsWith("search.js")) return other(url as string, options);
    calls.push({ url: String(url), body: JSON.parse(options.body), headers: options.headers });
    const content = answers.shift() ?? "nothing left";
    return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content }, finish_reason: "stop" }] })}\n\ndata: [DONE]\n\n`, { headers: { "content-type": "text/event-stream" } });
  }) as typeof fetch;
}
const code = (names: string) => "Do this:\n```python\nfrom vector2 import " + names + "\n```";
const sent = (at: number) => JSON.parse(calls[at]!.body.messages[1].content);

test("a made-up name is corrected once, and never a third time", async () => {
  says(code("App, FastRouter"), code("App, unit"));
  const all = await events(await POST(question()));
  expect(all.at(-1)).toMatchObject({ type: "done", text: code("App, unit"), cut: false });
  expect(all.some((one) => one.type === "stage" && one.stage === "again")).toBe(true);
  expect(sent(1).correct_it).toContain("FastRouter");
  expect(sent(1).correct_it).not.toContain("App");
  says(code("FastRouter"), code("SlowRouter"), "never asked");
  clock += 120_000;
  const twice = await events(await POST(question()));
  expect(calls).toHaveLength(4);
  expect((twice.at(-1) as { text: string }).text).toEndWith("`SlowRouter` is not in the guides of 2.0.");
});

test("every question brings the basics, and a follow-up finds what the talk is about", async () => {
  await events(await POST(question({}, { question: "And with a filter?", history: [{ question: "How do I read all orders from the database?", answer: "With find." }] })));
  const { basics, guides } = sent(0);
  expect(guides.some((one: { url: string }) => one.url.startsWith("database.html"))).toBe(true);
  expect([...basics, ...guides].map((one: { url: string }) => one.url)).toContain("handlers.html#units-and-paths");
  expect(JSON.stringify(basics).length + JSON.stringify(guides).length).toBeLessThan(30_000);
});
