import { EditorView } from "codemirror";
import { syntaxHighlighting } from "@codemirror/language";
import { classHighlighter } from "@lezer/highlight";

/** The editor in the greys of the page, light or dark. Weight and italic tell the words apart. */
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
    ".tok-keyword, .tok-bool, .tok-atom, .tok-definition": { fontWeight: "800" },
    ".tok-string, .tok-propertyName": { color: "var(--muted)" },
    ".tok-comment": { color: "var(--muted)", fontStyle: "italic" },
    ".tok-typeName, .tok-className, .tok-meta": { fontStyle: "italic" },
    ".tok-number": { textDecoration: "underline dotted", textUnderlineOffset: "3px" },
  }),
];
