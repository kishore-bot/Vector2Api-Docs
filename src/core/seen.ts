/** What ran and what came back, as a page shows it. The tutorial and the book read the same files. */

export type Call = { path: string; method?: string; token?: string; body?: string; headers?: string[]; form?: string[] };
/** One entry of `seen.json`, written by `tutorial/try_step.py`. */
export type Seen = Omit<Call, "path"> & { say: string; run: string; status: number; out: string; during?: Call; name?: string };

const URL = "https://127.0.0.1:8443";
export const LANGUAGES: Record<string, string> = { py: "python", toml: "toml" };
const MOST_LINES = 40;

export async function read(path: string, who: string) {
  const file = Bun.file(path);
  if (!(await file.exists())) throw Error(`${who} needs the file ${path}`);
  return (await file.text()).replace(/\r\n/g, "\n");
}

export function block(language: string, text: string) {
  const fence = text.includes("```") ? "````" : "```";
  return `${fence}${language}\n${text.trimEnd()}\n${fence}`;
}

export function curl({ path, method = "GET", token, body, headers = [], form = [] }: Call) {
  const words = ["curl -k"];
  // With a body curl sends POST by itself.
  if (method !== "GET" && !((body || form.length) && method === "POST")) words.push("-X " + method);
  words.push(path.includes("?") ? `"${URL}${path}"` : URL + path);
  // A real token is long, and another one at each login.
  if (token) words.push(`-H "Authorization: Bearer ${token.length > 40 ? "$TOKEN" : token}"`);
  for (const part of form) words.push(/[;\s]/.test(part) ? `-F "${part}"` : `-F ${part}`);
  for (const header of headers) words.push(`-H "${header}"`);
  if (body) words.push(`-H "Content-Type: application/json" -d '${body.replaceAll("'", "'\\''")}'`);
  return block("bash", words.join(" "));
}

function output(text: string) {
  const short = text.replace(/"([^"\s]{20})[^"\s]{100,}"/g, '"$1..."');
  const lines = short.split("\n");
  return lines.length > MOST_LINES ? [...lines.slice(0, MOST_LINES), "..."].join("\n") : short;
}

/** One command or call: what to type, and what came back. A call has a status, a command has none. */
export function entry(seen: Seen) {
  const called = seen.status >= 100;
  const [method, path] = seen.run.split(" ");
  const made = [
    called ? curl({ ...seen, method, path }) : block("bash", seen.run),
  ];
  if (seen.say) made.unshift(seen.say + ".");
  if (seen.during) made.push("While this runs, do this in a third terminal:", curl(seen.during));
  const back = [called ? "HTTP " + seen.status : "", output(seen.out)].filter(Boolean).join("\n");
  if (back) made.push(block("text", back));
  return made;
}
