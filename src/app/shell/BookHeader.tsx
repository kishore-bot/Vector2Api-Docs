import { Menu, Moon, PanelLeft, Printer, Search, SlidersHorizontal, Sun } from "lucide-react";
import { Brand } from "./Brand";

/** The top of the reader of the book: contents, search in the book, size of the text, theme, print. */
export function BookHeader() {
  return (
    <header>
      <div className="head">
        <button className="mobile menu" aria-label="Open contents" aria-controls="nav" aria-expanded="false">
          <Menu />
        </button>
        <button className="fold" aria-label="Show or hide the contents" aria-controls="nav" title="Contents">
          <PanelLeft />
        </button>
        <Brand />
        <a className="where" href="book.html">
          The book
        </a>
        <button className="search" aria-label="Search the book">
          <Search />
          <span>Search the book</span>
          <kbd>⌘ K</kbd>
        </button>
        <button className="size" aria-label="Larger or smaller text" title="Size of the text">
          <span aria-hidden="true">
            A<small>a</small>
          </span>
        </button>
        <button className="theme" aria-label="Toggle light or dark theme" title="Switch theme">
          <Sun />
          <Moon />
        </button>
        <button className="print" aria-label="Print this chapter" title="Print this chapter">
          <Printer />
        </button>
        <button className="settings" aria-label="Reading preferences" title="Reading preferences">
          <SlidersHorizontal />
        </button>
      </div>
    </header>
  );
}
