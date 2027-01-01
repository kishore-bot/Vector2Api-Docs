import { EditorView } from "codemirror";
import { syntaxHighlighting } from "@codemirror/language";
import { classHighlighter } from "@lezer/highlight";

/** The editor in the colours of the page's code, light or dark. */
export const greys = [
  syntaxHighlighting(classHighlighter),
  EditorView.theme({
    "&": { color: "var(--text)", backgroundColor: "var(--solid)" },
    ".cm-content": { caretColor: "var(--text)" },
    ".cm-cursor": { borderLeftColor: "var(--text)" },
    ".cm-gutters": { color: "var(--muted)", backgroundColor: "var(--solid)", border: "none" },
    ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "color-mix(in srgb, var(--text) 6%, transparent)" },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "color-mix(in srgb, var(--text) 24%, transparent)" },
    ".cm-selectionMatch, .cm-matchingBracket": { backgroundColor: "transparent", outline: "1px solid var(--edge)" },
    ".cm-panels, .cm-tooltip": { color: "var(--text)", backgroundColor: "var(--raise)" },
    ".tok-keyword, .tok-bool, .tok-atom, .tok-typeName": { color: "var(--syn-word)" },
    ".tok-definition, .tok-className, .tok-meta": { fontWeight: "700" },
    ".tok-string, .tok-propertyName": { color: "var(--syn-text)" },
    ".tok-comment": { color: "var(--muted)", fontStyle: "italic" },
    ".tok-number": { color: "var(--syn-number)" },
  }),
];
