import { askAi } from "../../../core/features";
import { ask, type Place, TIMES } from "./ask";
import { status } from "./provider";

/** For the site on Vercel: strangers ask with the key of the owner, so each limit is tighter. */
const PER_READER = 5;
const READERS = 1000;
const MINUTE = 60_000;
const seen = new Map<string, number[]>();

/** The names under which Vercel serves this project. It sets them itself. */
function hosts(): string[] {
  const { VERCEL_PROJECT_PRODUCTION_URL, VERCEL_URL, VERCEL_BRANCH_URL, SITE_HOST } = process.env;
  return [SITE_HOST, VERCEL_PROJECT_PRODUCTION_URL, VERCEL_URL, VERCEL_BRANCH_URL].filter((one) => !!one) as string[];
}
const hostOf = (req: Request) => hosts().find((host) => req.headers.get("origin") === "https://" + host);

function wait(reader: string): number {
  const now = Date.now();
  const times = (seen.get(reader) ?? []).filter((time) => now - time < MINUTE);
  if (times.length >= PER_READER) return Math.ceil((MINUTE - (now - times[0]!)) / 1000);
  // The oldest reader goes, so the memory has a limit.
  seen.delete(reader);
  if (seen.size >= READERS) seen.delete(seen.keys().next().value!);
  seen.set(reader, [...times, now]);
  return 0;
}

const web: Place = {
  // Gemini counts its thinking too, so a smaller number would cut answers.
  most: 4096,
  onlyGuides: true,
  refuse(req) {
    if (!askAi()) return { error: "Vecto is not here at the moment.", status: 404 };
    if (!hostOf(req)) return { error: "Ask on the page of the docs.", status: 403 };
    if (Number(req.headers.get("content-length") ?? 0) > 65_536) return { error: "The question is too long.", status: 413 };
    const after = wait(req.headers.get("x-real-ip") ?? "");
    return after ? { error: `At most ${PER_READER} questions in a minute.`, status: 429, after } : undefined;
  },
  async read(req) {
    // Only a name from the settings of Vercel comes here, never one that a request made up.
    const found = await fetch(`https://${hostOf(req)}/search.js`, { redirect: "error", signal: AbortSignal.timeout(8000) });
    if (!found.ok) throw Error("search.js: " + found.status);
    return found.text();
  },
};

/** Vercel ends a call after 60 seconds (`vercel.json`), so we end it before and say why. */
export function POST(req: Request): Promise<Response> {
  Object.assign(TIMES, { first: 40_000, next: 20_000, all: 55_000 });
  return ask(req, web);
}

export function GET(): Response {
  return Response.json(askAi() ? status() : { ready: false, label: "", model: "" }, { headers: { "Cache-Control": "no-store" } });
}
