/** Makes the pages of the tutorial out of the folders of `tutorial/`: the code that ran, and what it really gave. */

export type Step = { id: string; title: string; text: string };
type Call = { path: string; method?: string; token?: string; body?: string };
/** One entry of `seen.json`, written by `tutorial/try_step.py`. */
type Seen = Omit<Call, "path"> & { say: string; run: string; status: number; out: string; during?: Call };

const URL = "https://127.0.0.1:8443";
const LANGUAGES: Record<string, string> = { py: "python", toml: "toml" };
const MAIN = ["app.py", "vector.toml"];
const MOST_LINES = 40;
const two = (n: number) => String(n).padStart(2, "0");

async function read(path: string) {
  const file = Bun.file(path);
  if (!(await file.exists())) throw Error("The tutorial needs the file " + path);
  return (await file.text()).replace(/\r\n/g, "\n");
}

function block(language: string, text: string) {
  const fence = text.includes("```") ? "````" : "```";
  return `${fence}${language}\n${text.trimEnd()}\n${fence}`;
}

/** The part of `text.md` below a heading. */
function part(text: string, heading: string) {
  const found = text.split(/^## /m).find((one) => one.startsWith(heading + "\n"));
  return "## " + (found ?? heading).trim();
}

async function codeOf(folder: string, first: boolean) {
  const cwd = folder + "app/";
  const paths = (await Array.fromAsync(new Bun.Glob("**/*").scan({ cwd, dot: true })).catch(() => []))
    .map((path) => path.replaceAll("\\", "/"))
    .sort();
  const gone = Bun.file(folder + "gone.txt");
  const deleted = (await gone.exists()) ? (await gone.text()).split(/\s+/).filter(Boolean) : [];
  const shown = (path: string) =>
    !first || MAIN.includes(path) || (path.startsWith("features/") && !/(^|\/)test_/.test(path));

  const made = [
    "## The code",
    !paths.length
      ? "No file changes in this step."
      : first
        ? "`vector2 new todo` makes these files."
        : "These files are new or changed. The others stay as they are.",
    ...deleted.map((path) => `Delete \`${path}\`.`),
  ];
  for (const path of paths.filter(shown)) {
    const text = await read(cwd + path);
    made.push(
      text.trim()
        ? `### ${path}\n\n${block(LANGUAGES[path.split(".").pop()!] ?? "text", text)}`
        : `\`${path}\` is an empty file.`,
    );
  }
  const others = paths.filter((path) => !shown(path));
  if (others.length) made.push(`It also makes ${others.map((path) => `\`${path}\``).join(", ")}.`);
  return made;
}

function curl({ path, method = "GET", token, body }: Call) {
  const words = ["curl -k"];
  // With a body curl sends POST by itself.
  if (method !== "GET" && !(body && method === "POST")) words.push("-X " + method);
  words.push(path.includes("?") ? `"${URL}${path}"` : URL + path);
  // A real token is long, and another one at each login.
  if (token) words.push(`-H "Authorization: Bearer ${token.length > 40 ? "$TOKEN" : token}"`);
  if (body) words.push(`-H "Content-Type: application/json" -d '${body.replaceAll("'", "'\\''")}'`);
  return block("bash", words.join(" "));
}

function output(text: string) {
  const short = text.replace(/"([^"\s]{20})[^"\s]{100,}"/g, '"$1..."');
  const lines = short.split("\n");
  return lines.length > MOST_LINES ? [...lines.slice(0, MOST_LINES), "..."].join("\n") : short;
}

function entry(seen: Seen) {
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

function runOf(seen: Seen[]) {
  const from = seen.findIndex((one) => one.status >= 100);
  const before = from < 0 ? seen : seen.slice(0, from);
  const made = ["## Run it", ...before.flatMap(entry)];
  if (from < 0) return made;
  return [
    ...made,
    "Start the app with `vector2 dev`, and leave it running. In a second terminal:",
    ...seen.slice(from).flatMap(entry),
  ];
}

export async function pages(folder = "tutorial/"): Promise<Step[]> {
  const plan = Bun.TOML.parse(await read(folder + "plan.toml")) as { step: { title: string; menu?: string }[] };
  const titles = plan.step.map((one) => one.title);
  return Promise.all(
    titles.map(async (title, i) => {
      const here = `${folder}step${two(i + 1)}/`;
      const text = await read(here + "text.md");
      const seen: Seen[] = JSON.parse(await read(here + "seen.json"));
      const next = titles[i + 1];
      const made = [
        `# Step ${i + 1}: ${title}`,
        part(text, "What you build"),
        ...(await codeOf(here, i === 0)),
        ...runOf(seen),
        part(text, "How it works"),
        part(text, "If it does not work"),
        next
          ? `Next: [Step ${i + 2}: ${next}](tutorial-${two(i + 2)}.md)`
          : "This was the last step. All guides are in the menu.",
      ];
      return { id: "tutorial-" + two(i + 1), title: `${i + 1}. ${plan.step[i].menu ?? title}`, text: made.join("\n\n") + "\n" };
    }),
  );
}
