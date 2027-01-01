/** The requests of the live line. Their answers are not written here: they are read out of the recorded runs of the
 *  book, and a run that no longer says the same stops the build. */
import { read, type Seen } from "../../../core/seen";
import type { Station } from "./track";

type Probe = { label: string; chapter: number; name: string; status: number; stations: Station[]; told: string };

const CHECKS: Station[] = ["route", "caller", "rights", "limits", "types"];
const until = (last: Station) => CHECKS.slice(0, CHECKS.indexOf(last) + 1);

export const PROBES: Probe[] = [
  {
    label: "A good one", chapter: 4, name: "loud", status: 200, stations: [...CHECKS, "python", "answer"],
    told: "It passes every check. Then your method runs: it reads the note and writes it in capitals.",
  },
  {
    label: "Answered without Python", chapter: 4, name: "one", status: 200, stations: [...CHECKS, "database", "answer"],
    told: "The method only passes the row on, so the engine asks the database itself. Your Python never runs.",
  },
  {
    label: "Wrong type", chapter: 4, name: "bad", status: 422, stations: until("types"),
    told: "The id is typed int, and x is no whole number. Refused before any of your code.",
  },
  {
    label: "No such row", chapter: 4, name: "none", status: 404, stations: [...CHECKS, "database"],
    told: "Every check passes, but there is no note 9. The database has nothing to give.",
  },
  {
    label: "No token", chapter: 9, name: "nobody", status: 401, stations: until("caller"),
    told: "The engine does not know who is calling, so it goes no further. No Python runs.",
  },
  {
    label: "No permission", chapter: 9, name: "ann-all", status: 403, stations: until("rights"),
    told: "The engine knows Ann, but she has no right to read every note. No Python runs.",
  },
];

export type Answered = Omit<Probe, "name" | "chapter"> & {
  id: string;
  chapter: number;
  method: string;
  path: string;
  token?: string;
  /** The answer as the app gave it, set out over lines. */
  body: string;
  /** The page of the book that shows this run. */
  from: string;
};

const PAGES: Record<number, string> = { 4: "book-04-engine", 9: "book-09-access" };

export async function probes(list: Probe[] = PROBES, folder = "book/"): Promise<Answered[]> {
  return Promise.all(
    list.map(async ({ name, chapter, ...probe }) => {
      const file = `${folder}ch${String(chapter).padStart(2, "0")}/seen.json`;
      const seen: Seen[] = JSON.parse(await read(file, "The start page"));
      const one = seen.find((s) => s.name === name);
      if (!one) throw Error(`${file} has no call named ${name}: the live line of the start page shows it`);
      if (one.status !== probe.status) throw Error(`${file}: ${name} answered ${one.status}, not ${probe.status}`);
      const [method, path] = one.run.split(" ");
      return { ...probe, id: name, chapter, method, path, token: one.token, body: pretty(one.out), from: PAGES[chapter] };
    }),
  );
}

/** One field on each line, as long as it does not fit on one. */
function pretty(text: string): string {
  const write = (v: unknown, pad: string): string => {
    const short = JSON.stringify(v);
    if (v === null || typeof v !== "object" || short.length + pad.length <= 46) return short;
    const inner = pad + "  ";
    const list = Array.isArray(v);
    const parts = list
      ? (v as unknown[]).map((item) => write(item, inner))
      : Object.entries(v).map(([key, item]) => JSON.stringify(key) + ": " + write(item, inner));
    return `${list ? "[" : "{"}\n${parts.map((part) => inner + part).join(",\n")}\n${pad}${list ? "]" : "}"}`;
  };
  return write(JSON.parse(text), "");
}
