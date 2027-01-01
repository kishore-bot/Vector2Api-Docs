import { readdir, copyFile } from "node:fs/promises";
import { join } from "node:path";
const source = process.argv[2] || "../../Vector2Api 2.0/docs";
const pages = (await readdir(source)).filter((name) => name.endsWith(".md"));
if (!pages.includes("start.md"))
  throw Error("Expected the Vector2API docs folder");
for (const page of pages)
  await copyFile(join(source, page), join("content", page));
console.log(
  "Updated",
  pages.length,
  "files. Review retired pages manually before building.",
);
