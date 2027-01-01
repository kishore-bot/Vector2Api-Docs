import { X } from "lucide-react";
import type { Page } from "../../features/guides/model/catalog";

/** The menu with all pages. The pane stands still and its list scrolls inside, so the rim
 *  goes around the scrollbar too. */
export function Nav({ page, pages }: { page: Page; pages: Page[] }) {
  return (
    <aside id="nav" className="glass">
      <div className="pages">
      <button className="mobile close" aria-label="Close navigation">
        <X />
      </button>
      {[...new Set(pages.map((p) => p.group))].map((group) => (
        <div key={group}>
          <h4>{group}</h4>
          {pages
            .filter((d) => d.group === group)
            .map(({ id, title }) => (
              <a
                key={id}
                href={id + ".html"}
                aria-current={page.id === id ? "page" : undefined}
              >
                  {title}
              </a>
            ))}
        </div>
      ))}
      </div>
    </aside>
  );
}
