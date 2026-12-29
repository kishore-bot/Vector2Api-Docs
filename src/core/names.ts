// Finds names in the code of an answer that no guide knows: the model made them up.
// `agent/vecto/names.py` does the same.
const BLOCK = /```(\w*)[^\n]*\n([\s\S]*?)(?:```|$)/g;
const FROM = /^\s*from\s+(vector2(?:\.\w+)*)\s+import\s+(\([^)]*\)|[^\n]+)/gm;
const IMPORT = /^\s*import\s+(vector2(?:\.\w+)+)/gm;

/** What the code imports from `vector2` that stands in none of the guides. */
export function unknown(answer: string, guides: string): string[] {
  const code = [...answer.matchAll(BLOCK)].map((found) => found[2]).join("\n");
  const names = new Set([...code.matchAll(IMPORT)].map((found) => found[1]!));
  for (const [, module, listed] of code.matchAll(FROM)) {
    names.add(module!);
    for (const one of listed!.replace(/#[^\n]*/g, "").replace(/[()]/g, "").split(",")) {
      const name = one.trim().split(/\s+/)[0];
      if (name && /^\w+$/.test(name)) names.add(name);
    }
  }
  const known = (name: string) => new RegExp(`(?<![\\w.])${name.replaceAll(".", "\\.")}(?!\\w)`).test(guides);
  return [...names].filter((name) => !known(name)).sort();
}
