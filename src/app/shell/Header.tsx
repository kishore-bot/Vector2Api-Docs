import { askAi } from "../../core/features";
import { Menu, Moon, Search, SlidersHorizontal, Sparkles, Sun } from "lucide-react";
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
      <div className="head">
        <button
          className="mobile menu"
          aria-label="Open navigation"
          aria-controls="nav"
          aria-expanded="false"
        >
          <Menu />
        </button>
        <a className="brand" href="index.html">
          <svg viewBox="0 0 24 24">
            <defs>
              <linearGradient id="identity" x2="1" y2=".3">
                <stop stopColor="#6ae4ff" />
                <stop offset=".5" stopColor="#8295ff" />
                <stop offset="1" stopColor="#bd95ff" />
              </linearGradient>
            </defs>
            <path d={mark} fill="url(#identity)" />
          </svg>
          Vector2API <small>v2.0</small>
        </a>
        <div className="primary">
          {links.map(([url, label]) => (
            <a
              key={url}
              className={
                url === selected
                  ? "selected"
                  : ""
              }
              href={url + ".html"}
            >
              {label}
            </a>
          ))}
        </div>
        <button className="search" aria-label="Search docs">
          <Search />
          <span>Search docs…</span>
          <kbd>⌘ K</kbd>
        </button>
        {askAi() && (
          <button
            className="ask"
            aria-label="Ask Vecto and open code editor"
            title="Ask Vecto"
          >
            <Sparkles />
            <span>Ask Vecto</span>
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
