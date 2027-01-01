/**
 * Makes the pages of the book out of the folders of `book/`. A chapter says in its `text.md` what to bring in:
 * `{{file app/app.py}}`, `{{file app/app.py lines=2-5}}`, `{{seen "name"}}`. So the book shows no code that did not
 * run and no answer that did not come: `ran.json` says which files and answers belong to the last good run.
 */
import { createHash } from "node:crypto";
import { block, entry, LANGUAGES, read as fileOf, type Seen } from "../../../core/seen";
import { changed, type Listing } from "./listings";
import type { Planned } from "./parts";

/** `number` and `listings` belong to a chapter; the page of the contents has the plan of all and its opening words. */
export type BookPage = { id: string; title: string; text: string; number?: string; listings?: Listing[]; planned?: Planned[]; intro?: string };
/** `number` is "0" to "21" or a letter for an appendix. A chapter without `ready` is only named in the contents. */
type Chapter = { number: string; page: string; title: string; menu?: string; ready?: boolean };

const read = (path: string) => fileOf(path, "The book");
const appendix = (c: Chapter) => /^[A-Z]$/.test(c.number);
const folderOf = (c: Chapter) => (appendix(c) ? "app" + c.number : "ch" + c.number.padStart(2, "0"));
const label = (c: Chapter, title: string) => (c.number === "0" ? title : `${c.number}. ${title}`);
const heading = (c: Chapter) => (appendix(c) ? `Appendix ${c.number}: ${c.title}` : label(c, c.title));
const hash = (text: string) => createHash("sha256").update(text).digest("hex");

/** The files and answers of a chapter, checked against its last good run. */
async function ranIn(folder: string) {
  const seen: Seen[] = JSON.parse(await read(folder + "seen.json"));
  const names = new Map<string, Seen>();
  for (const one of seen) {
    if (!one.name) continue;
    if (names.has(one.name)) throw Error(`${folder}seen.json: two calls are named ${one.name}`);
    names.set(one.name, one);
  }
  const apps = await Array.fromAsync(new Bun.Glob("app*/**/*").scan({ cwd: folder, dot: true }));
  // What a run makes (keys, databases, migrations) is not a source: only the files a reader could write.
  const found = apps.map((p) => p.replaceAll("\\", "/")).filter((p) => !/__pycache__\/|(^|\/)(\.vector|migrations)\/|(^|\/)secrets\.toml$|\.db(-shm|-wal)?$/.test(p));
  const ran: Record<string, string> = JSON.parse(await read(folder + "ran.json"));
  const here = [...found, "seen.json", "try.toml"].sort();
  const changed = [...new Set([...here, ...Object.keys(ran)])].filter(
    (path) => !here.includes(path) || !(path in ran),
  );
  for (const path of here) if (path in ran && hash(await read(folder + path)) !== ran[path]) changed.push(path);
  if (changed.length) throw Error(`${folder}: ${changed.join(", ")} changed since the last run: run it again`);
  return { files: new Set(found), names };
}

type Ran = Awaited<ReturnType<typeof ranIn>> | undefined;

async function fileBlock(folder: string, ran: Ran, path: string, lines?: string) {
  if (!ran?.files.has(path)) throw Error(`${folder}text.md: no file that ran is called ${path}`);
  let text = (await read(folder + path)).replace(/\n$/, "");
  let label = "`" + path.replace(/^app[^/]*\//, "") + "`";
  if (lines) {
    const [from, to] = lines.split("-").map(Number);
    const all = text.split("\n");
    if (!(from >= 1 && to >= from && to <= all.length))
      throw Error(`${folder}text.md: ${path} has ${all.length} lines, not lines=${lines}`);
    text = all.slice(from - 1, to).join("\n");
    label += `, lines ${from} to ${to}`;
  }
  return { made: `${label}\n\n${block(LANGUAGES[path.split(".").pop()!] ?? "text", text)}`, shown: text };
}

/** The folders of a chapter whose code is wrong on purpose, and how it shows: `try.toml` says that the command fails. */
async function wrongIn(folder: string) {
  const file = Bun.file(folder + "try.toml");
  if (!(await file.exists())) return new Map<string, Listing["mark"]>();
  const plan = Bun.TOML.parse(await file.text()) as { before?: { app?: string; run: string; code?: number }[] };
  return new Map(
    (plan.before ?? [])
      .filter((one) => one.code && one.app)
      .map((one): [string, Listing["mark"]] => [one.app!, one.run === "vector2 check" ? "does not start" : "refused"]),
  );
}

async function body(folder: string) {
  const text = await read(folder + "text.md");
  if (text.includes("```")) throw Error(`${folder}text.md: no code block written by hand, use {{file}} or {{seen}}`);
  const ran = (await Bun.file(folder + "try.toml").exists()) ? await ranIn(folder) : undefined;
  const made: string[] = [];
  const wrong = await wrongIn(folder);
  const listings: Listing[] = [];
  // Each file of the app as the chapter last showed it, to mark what is new in it.
  const shown = new Map<string, string>();
  for (const line of text.split("\n")) {
    const file = /^\{\{file (\S+?)(?: lines=(\d+-\d+))?\}\}$/.exec(line);
    const seen = /^\{\{seen "([^"]+)"\}\}$/.exec(line);
    if (file) {
      const one = await fileBlock(folder, ran, file[1], file[2]);
      made.push(one.made);
      const [app, ...rest] = file[1].split("/");
      const name = rest.join("/");
      listings.push({ file: name, mark: wrong.get(app), changed: changed(shown.get(name), one.shown) });
      // A part of a file, or code that is wrong on purpose, is not what the next one builds on.
      if (!file[2] && !wrong.get(app)) shown.set(name, one.shown);
    }
    else if (seen) {
      const one = ran?.names.get(seen[1]);
      if (!one) throw Error(`${folder}text.md: seen.json has no call named ${seen[1]}`);
      made.push(entry(one).join("\n\n"));
    } else if (line.includes("{{")) throw Error(`${folder}text.md: not a directive: ${line}`);
    else made.push(line);
  }
  return { text: made.join("\n").trim() + "\n", listings };
}

function contents(chapters: Chapter[], intro: string) {
  const line = (c: Chapter) =>
    c.ready ? `- [${label(c, c.title)}](book-${c.page}.md)` : `- ${label(c, c.title).replace(/^(\w+)\./, "$1\\.")} (not written yet)`;
  const lists = [
    ["Chapters", chapters.filter((c) => !appendix(c))],
    ["Appendices", chapters.filter(appendix)],
  ] as const;
  const made = lists.filter(([, list]) => list.length).map(([name, list]) => `## ${name}\n\n${list.map(line).join("\n")}`);
  return ["# The book", intro.trim(), ...made].filter(Boolean).join("\n\n") + "\n";
}

export async function book(folder = "book/"): Promise<BookPage[]> {
  const plan = Bun.TOML.parse(await read(folder + "plan.toml")) as { chapter: Chapter[] };
  const ready = await Promise.all(
    plan.chapter
      .filter((c) => c.ready)
      .map(async (c) => {
        const { text, listings } = await body(folder + folderOf(c) + "/");
        return {
          id: "book-" + c.page,
          title: label(c, c.menu ?? c.title),
          number: c.number,
          listings,
          text: `# ${heading(c)}\n\n${text}`,
        };
      }),
  );
  const intro = (await Bun.file(folder + "contents.md").exists()) ? await read(folder + "contents.md") : "";
  const front: BookPage = { id: "book", title: "Contents", text: contents(plan.chapter, intro), planned: plan.chapter, intro: intro.trim() };
  return [front, ...ready];
}
