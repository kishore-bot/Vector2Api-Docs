import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { code } from "./code";

/** A code block, or the picture of a diagram that `scripts/diagrams.py` drew. */
export function block(text: string, lang?: string) {
  if (lang !== "mermaid") return code(text, lang);
  const name = createHash("sha256").update(text.trim()).digest("hex");
  const file = `content/diagrams/${name.slice(0, 12)}.svg`;
  try {
    return `<figure class="diagram">${readFileSync(file, "utf8")}</figure>`;
  } catch {
    throw Error("A diagram changed: run python scripts/diagrams.py");
  }
}
