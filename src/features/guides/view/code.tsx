import { CodeXml, Copy, Check } from "lucide-react";
import { renderToStaticMarkup as html } from "react-dom/server";
import hl from "highlight.js";

/** A code block with its bar, as HTML. */
export function code(text: string, lang = "text") {
  const language = hl.getLanguage(lang) ? lang : "text";
  // What an app answered: its number says whether it passed or was refused.
  const status = Number(/^HTTP (\d{3})/.exec(text)?.[1]);
  const came = status ? (status < 400 ? " came" : " came refused") : "";
  return html(
    <div className={"code" + came + (text.split("\n").length <= 30 ? " short" : "")}>
      <div className="bar">
        <span className="language">{lang}</span>
        <button data-edit="" aria-label="Edit example">
          <CodeXml /> Edit
        </button>
        <button data-copy="" aria-label="Copy code">
          <Copy />
          <Check /> <span>Copy</span>
        </button>
      </div>
      <pre tabIndex={0}>
        <code
          dangerouslySetInnerHTML={{
            __html: hl.highlight(text, { language }).value,
          }}
        />
      </pre>
    </div>,
  );
}
