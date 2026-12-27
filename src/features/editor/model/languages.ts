/** The languages of the editor, and the ending of a downloaded file. */
export const endings: Record<string, string> = {
  python: "py",
  toml: "toml",
  json: "json",
  javascript: "js",
  bash: "sh",
  text: "txt",
};
export function known(language: string) {
  if (Object.hasOwn(endings, language)) return language;
  return language === "sh" ? "bash" : "text";
}
