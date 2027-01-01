import { Search, X } from "lucide-react";

/** `of`: what the field says it searches. */
export function SearchView({ of }: { of: string }) {
  return (
    <dialog id="find">
      <label>
        <Search />
        <input
          type="search"
          aria-label="Search documentation"
          placeholder={`Search ${of}…`}
        />
        <button aria-label="Close search">
          <X />
        </button>
      </label>
      <div id="results" />
    </dialog>
  );
}
