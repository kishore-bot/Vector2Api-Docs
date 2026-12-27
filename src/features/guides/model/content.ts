import { readdir } from "node:fs/promises";

const FOLDER = "content/";
export const files = () => readdir(FOLDER);
export async function read(id: string) {
  const text = await Bun.file(FOLDER + id + ".md").text();
  return text.replace(/\r\n/g, "\n");
}
/** The first Python example of a guide. */
export const firstPython = (guide: string) =>
  guide.split("```python")[1].split("```")[0].trim();
