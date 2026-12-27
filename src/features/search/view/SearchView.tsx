import { Search, X } from "lucide-react";

export function SearchView() {
  return (
    <dialog id="find">
      <label>
        <Search />
        <input
          type="search"
          aria-label="Search documentation"
          placeholder="Search guides, code and commands…"
        />
        <button aria-label="Close search">
          <X />
        </button>
      </label>
      <div id="results" />
    </dialog>
  );
}
