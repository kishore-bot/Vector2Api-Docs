/** One section of a guide, as search, Ask Vecto and the MCP server read it. */
export type Section = {
  url: string;
  title: string;
  section: string;
  body: string;
};

// A script and not JSON: search also works when a page is opened as a file.
const HEAD = "window.docsIndex=";
export const write = (sections: Section[]) => HEAD + JSON.stringify(sections);
export const parse = (text: string): Section[] =>
  JSON.parse(text.slice(HEAD.length));
