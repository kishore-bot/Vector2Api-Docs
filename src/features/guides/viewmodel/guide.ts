import { Marked, Renderer } from "marked";
import type { Section } from "../../../core/sections";

/** Where the code of the guides stands. */
const SOURCE =
  "https://github.com/kishore-bot/Vector2Api/blob/pre-release/";

export type Heading = { slug: string; name: string };
export type Guide = { article: string; toc: Heading[]; sections: Section[] };

function slugOf(name: string, taken: Heading[]) {
  const slug =
    name
      .toLowerCase()
      .trim()
      // As GitHub does it: the guides link to each other there too.
      .replace(/[^a-z0-9 _-]/g, "")
      .replace(/ /g, "-") || "section";
  return slug + (taken.some((t) => t.slug === slug) ? "-" + taken.length : "");
}

/**
 * Turns one Markdown guide into its article, its table of contents and its
 * sections for the search. `code` draws a code block: that is a view.
 */
export function guide(
  page: { title: string; url: string },
  markdown: string,
  code: (text: string, lang?: string) => string,
): Guide {
  const toc: Heading[] = [];
  const text = markdown
    .replace(/\]\(([\w-]+)\.md/g, "]($1.html")
    // Files of the code, as the guides link to them inside the repo.
    .replace(/\]\(\.\.\//g, "](" + SOURCE);
  const renderer = new Renderer();
  renderer.code = ({ text, lang }) => code(text, lang);
  renderer.heading = function ({ depth, tokens, text }) {
    const name = text.replace(/[`*]/g, "");
    const slug = slugOf(name, toc);
    if (depth === 2) toc.push({ slug, name });
    const inner = this.parser.parseInline(tokens);
    return `<h${depth} id="${slug}">${inner}</h${depth}>`;
  };
  const article = new Marked({ renderer }).parse(text, {
    async: false,
  }) as string;
  const sections = text.split(/^## /m).map((body, k) => {
    const heading = k ? toc[k - 1] : undefined;
    return {
      title: page.title,
      section: heading?.name || "",
      body: body.slice(0, 24000),
      url: page.url + (heading ? "#" + heading.slug : ""),
    };
  });
  return { article, toc, sections };
}
