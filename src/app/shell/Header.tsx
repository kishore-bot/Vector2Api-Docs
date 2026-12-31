import { askAi } from "../../core/features";
import { Menu, Moon, Search, SlidersHorizontal, Sun } from "lucide-react";
import { mark } from "../../core/brand";

const links = [
  ["index", "Docs"],
  ["reference", "API reference"],
  ["studio", "Vector Studio"],
  ["performance", "Performance"],
];

export function Header({ id }: { id: string }) {
  // A guide without a place of its own belongs to "Docs".
  const selected = links.some(([url]) => url === id) ? id : "index";
  return (
    <header>
      <div className="head glass">
        <button
          className="mobile menu"
          aria-label="Open navigation"
          aria-controls="nav"
          aria-expanded="false"
        >
          <Menu />
        </button>
        <a className="brand" href="index.html">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={mark.right} strokeWidth={mark.width} />
            <path d={mark.left} strokeWidth={mark.width} />
          </svg>
          Vector2API <small>2.0</small>
        </a>
        <div className="primary">
          {links.map(([url, label]) => (
            <a
              key={url}
              className={url === selected ? "selected" : ""}
              href={url + ".html"}
            >
              {label}
            </a>
          ))}
        </div>
        <button className="search" aria-label="Search docs">
          <Search />
          <span>Search docs</span>
          <kbd>⌘ K</kbd>
        </button>
        {askAi() && (
          <button
            className="ask"
            aria-label="Ask Vecto and open code editor"
            title="Ask Vecto"
          >
            <span>
              Ask<b> Vecto</b>
            </span>
          </button>
        )}
        <button
          className="theme"
          aria-label="Toggle light or dark theme"
          title="Switch theme"
        >
          <Sun />
          <Moon />
        </button>
        <button
          className="settings"
          aria-label="Reading preferences"
          title="Reading preferences"
        >
          <SlidersHorizontal />
        </button>
      </div>
    </header>
  );
}
