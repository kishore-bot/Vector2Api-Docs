/** The docs as a transit map: each group of the menu is a line with a colour of its own (see `style.css`), each page a
 *  station on it. A group without a colour here is drawn in the neutral grey. */
const LINES: Record<string, string> = {
  "Getting started": "start",
  Tutorial: "tutorial",
  "The book": "book",
  Web: "web",
  Files: "files",
  Data: "data",
  "Access & security": "access",
  Structure: "structure",
  Background: "background",
  Integrations: "integrations",
  AI: "ai",
  Tools: "tools",
};
export const lineOf = (group: string) => LINES[group] ?? "neutral";
