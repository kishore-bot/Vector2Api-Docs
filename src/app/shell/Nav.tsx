import { X } from "lucide-react";
import type { Page } from "../../features/guides/model/catalog";

/** The menu with all pages. */
export function Nav({ page, pages }: { page: Page; pages: Page[] }) {
  return (
    <aside id="nav">
      <button className="mobile close" aria-label="Close navigation">
        <X />
      </button>
      {[...new Set(pages.map((p) => p.group))].map((group) => (
        <div key={group}>
          <h4>{group}</h4>
          {pages
            .filter((d) => d.group === group)
            .map(({ id, title, Icon }) => (
              <a
                key={id}
                href={id + ".html"}
                aria-current={page.id === id ? "page" : undefined}
              >
                <Icon />
                {title}
              </a>
            ))}
        </div>
      ))}
    </aside>
  );
}
