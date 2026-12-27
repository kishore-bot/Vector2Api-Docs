import type { Section } from "../../../core/sections";
import { loadScript } from "../../../core/dom";

declare global {
  interface Window {
    docsIndex: Section[];
  }
}
/** The sections of all guides. They are loaded when search is opened first. */
export async function load() {
  await loadScript("search.js");
  return window.docsIndex;
}
