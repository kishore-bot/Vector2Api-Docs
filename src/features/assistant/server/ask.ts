import { readAnswer } from "./answer";
import { context } from "./context";
import { payload } from "./payload";
import { provider } from "./provider";

function reply(data: object, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
function fail(error: string, status: number) {
  return reply({ error }, status);
}
// An agent may ask its model twice.
const MOST_MS = 110_000;
const recent: number[] = [];
let active = 0;
/** `POST /api/ask`: only for this computer, with limits. */
export async function ask(req: Request) {
  const host = req.headers.get("host") || "";
  if (
    !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
    req.headers.get("origin") !== "http://" + host
  )
    return fail("Use the local docs server.", 403);
  if (
    req.method !== "POST" ||
    req.headers.get("content-type") !== "application/json"
  )
    return fail("Send a JSON question.", 400);
  const service = provider();
  if (!service.ready) return fail("Configure your AI provider in Start-AI.cmd.", 503);
  const data = await req.json().catch(() => null);
  if (
    typeof data?.question !== "string" ||
    !data.question.trim() ||
    data.question.length > 1600 ||
    typeof data.page !== "string" ||
    !/^[\w-]+\.html$/.test(data.page) ||
    typeof data.code !== "string" ||
    data.code.length > 12000
  )
    return fail("Check the question and code length.", 400);
  const now = Date.now();
  while (recent.length && now - recent[0] > 60000) recent.shift();
  if (recent.length >= 10 || active >= 2)
    return fail("Too many questions. Wait a minute and try again.", 429);
  recent.push(now);
  active++;
  try {
    const guides = await context(
      data.question,
      data.page === "index.html" ? "start.html" : data.page,
    );
    const call = payload(service, {
      question: data.question,
      code: data.code,
      guides,
    });
    const res = await fetch(call.url, {
      method: "POST",
      headers: call.headers,
      redirect: "error",
      signal: AbortSignal.any([AbortSignal.timeout(MOST_MS), req.signal]),
      body: call.body,
    });
    if (!res.ok)
      return fail(
        res.status === 429
          ? "Provider quota exceeded. Try again later."
          : res.status === 400 || res.status === 403
            ? "The provider rejected the request. Check the API key and model settings."
            : res.status === 404
              ? "Check the endpoint and model ID."
              : "The provider is unavailable. Retry shortly.",
        res.status === 429 ? 429 : 502,
      );
    const read = readAnswer(await res.json(), service.kind === "compatible");
    if (!read) return fail("No complete answer. Try a shorter question.", 502);
    return reply({
      ...read,
      // An agent searches by itself and says what it used.
      guides:
        read.guides ??
        guides.map(({ title, section, url }) => ({ title, section, url })),
    });
  } catch {
    return fail(
      "Could not get a valid AI response. Retry or shorten the question.",
      502,
    );
  } finally {
    active--;
  }
}
