// Finds names in the code of an answer that Vector2API does not have: the model made them up.
import names from "./names.json";

/** What each module offers, from `scripts/names.py`. */
const MODULES: Record<string, string[]> = names;
const BLOCK = /```(\w*)[^\n]*\n([\s\S]*?)(?:```|$)/g;
const FROM = /^\s*from\s+(vector2(?:\.\w+)*)\s+import\s+(\([^)]*\)|[^\n]+)/gm;
const IMPORT = /^\s*import\s+(vector2(?:\.\w+)+)/gm;

/** Each wrong import of an answer, with the right module when there is one. */
export function unknown(answer: string): string[] {
  const code = [...answer.matchAll(BLOCK)].map((found) => found[2]).join("\n");
  const wrong = new Set<string>();
  const look = (module: string) => MODULES[module] ?? void wrong.add(module);
  for (const [, module] of code.matchAll(IMPORT)) look(module!);
  for (const [, module, listed] of code.matchAll(FROM)) {
    const offered = look(module!);
    if (!offered) continue;
    for (const one of listed!.replace(/#[^\n]*/g, "").replace(/[()]/g, "").split(",")) {
      const name = one.trim().split(/\s+/)[0]!;
      if (!/^\w+$/.test(name) || offered.includes(name) || MODULES[`${module}.${name}`]) continue;
      const home = Object.keys(MODULES).find((other) => MODULES[other]!.includes(name));
      wrong.add(home ? `${name} from ${module} (import it from ${home})` : name);
    }
  }
  return [...wrong].sort();
}
