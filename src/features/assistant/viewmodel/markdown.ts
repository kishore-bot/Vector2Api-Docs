/** The small part of Markdown that Vecto writes, read into plain data. The view draws it as text, never as HTML. */

export type Span =
  | { kind: "text" | "code" | "strong"; text: string }
  | { kind: "link"; text: string; url: string };
export type Block =
  | { kind: "code"; language: string; text: string; open: boolean }
  | { kind: "text"; spans: Span[] }
  | { kind: "heading"; spans: Span[] }
  | { kind: "list"; ordered: boolean; items: Span[][] };

const FENCE = /^\s{0,3}(`{3,}|~{3,})\s*([\w+#.-]*)/;
const ITEM = /^\s*(?:[-*•]|(\d+)[.)])\s+(.*)$/;
const HEADING = /^#{1,6}\s+(.*?)\s*#*$/;
// Only links to our own pages: the model may write any address.
const SPAN = /`([^`\n]+)`|\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\(([\w-]+)\.(?:md|html)(#[\w-]+)?\)/g;

export function spans(line: string): Span[] {
  const found: Span[] = [];
  let from = 0;
  for (const match of line.matchAll(SPAN)) {
    if (match.index > from) found.push({ kind: "text", text: line.slice(from, match.index) });
    const [all, code, strong, text, page, section = ""] = match;
    if (code !== undefined) found.push({ kind: "code", text: code });
    else if (strong !== undefined) found.push({ kind: "strong", text: strong });
    else found.push({ kind: "link", text, url: `${page}.html${section}` });
    from = match.index + all.length;
  }
  if (from < line.length) found.push({ kind: "text", text: line.slice(from) });
  return found;
}

/** Also reads a text that is still being written: a code block without an end is `open`. */
export function blocks(text: string): Block[] {
  const made: Block[] = [];
  let paragraph: string[] = [];
  const end = () => {
    if (paragraph.length) made.push({ kind: "text", spans: spans(paragraph.join("\n")) });
    paragraph = [];
  };
  const all = text.replace(/\r\n/g, "\n").split("\n");
  for (let i = 0; i < all.length; i++) {
    const line = all[i];
    const fence = line.match(FENCE);
    if (fence) {
      end();
      const [, mark, language] = fence;
      const code: string[] = [];
      let open = true;
      for (i++; i < all.length; i++) {
        const stop = all[i].trim();
        if (stop.startsWith(mark) && !stop.replaceAll(mark[0], "")) {
          open = false;
          break;
        }
        code.push(all[i]);
      }
      made.push({ kind: "code", language: language || "text", text: code.join("\n").trimEnd(), open });
      continue;
    }
    const item = line.match(ITEM);
    if (item) {
      end();
      const ordered = item[1] !== undefined;
      const last = made.at(-1);
      // An empty line between two items does not end a list.
      if (last?.kind === "list" && last.ordered === ordered) last.items.push(spans(item[2]));
      else made.push({ kind: "list", ordered, items: [spans(item[2])] });
      continue;
    }
    const heading = line.match(HEADING);
    if (heading) {
      end();
      made.push({ kind: "heading", spans: spans(heading[1]) });
    } else if (line.trim()) paragraph.push(line.trim());
    else end();
  }
  end();
  return made;
}
