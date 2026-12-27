import type { Block, Span } from "../viewmodel/markdown";

/** What a code block can do. */
export type CodeActions = { use(code: string, language: string): void };

function make<K extends keyof HTMLElementTagNameMap>(tag: K, name = "", text = "") {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (text) node.textContent = text;
  return node;
}

function inline(spans: Span[]) {
  return spans.map((span) => {
    if (span.kind === "text") return document.createTextNode(span.text);
    if (span.kind !== "link") return make(span.kind, "", span.text);
    const a = make("a", "", span.text);
    a.href = span.url;
    a.target = "_blank";
    a.rel = "noopener";
    return a;
  });
}

function button(text: string, act: (button: HTMLButtonElement) => void) {
  const made = make("button", "", text);
  made.type = "button";
  made.onclick = () => act(made);
  return made;
}

async function copy(text: string, on: HTMLButtonElement) {
  const old = "Copy";
  try {
    await navigator.clipboard.writeText(text);
    on.textContent = "Copied";
  } catch {
    on.textContent = "Not allowed"; // a page without https, or a browser that says no
  }
  setTimeout(() => (on.textContent = old), 1500);
}

function draw(block: Block, actions: CodeActions): HTMLElement {
  if (block.kind === "text" || block.kind === "heading") {
    const node = make(block.kind === "text" ? "p" : "h5");
    node.append(...inline(block.spans));
    return node;
  }
  if (block.kind === "list") {
    const list = make(block.ordered ? "ol" : "ul");
    for (const item of block.items) {
      const li = make("li");
      li.append(...inline(item));
      list.append(li);
    }
    return list;
  }
  const box = make("div", "snippet"),
    bar = make("div", "cap"),
    pre = make("pre", "", block.text);
  pre.tabIndex = 0;
  bar.append(make("span", "", block.language));
  // Half of a program is of no use.
  if (!block.open)
    bar.append(
      button("Copy", (on) => void copy(block.text, on)),
      button("Use in editor", () => actions.use(block.text, block.language)),
    );
  box.append(bar, pre);
  return box;
}

/**
 * Draws the blocks into `box`. Blocks that did not change keep their element, so a
 * selection or a button in them stays while the rest is still being written.
 */
export function drawer(box: HTMLElement, actions: CodeActions) {
  let keys: string[] = [];
  return (blocks: Block[]) => {
    const next = blocks.map((block) => JSON.stringify(block));
    next.forEach((key, i) => {
      if (key === keys[i]) return;
      const node = draw(blocks[i], actions);
      if (box.children[i]) box.children[i].replaceWith(node);
      else box.append(node);
    });
    while (box.children.length > next.length) box.lastElementChild!.remove();
    keys = next;
  };
}
