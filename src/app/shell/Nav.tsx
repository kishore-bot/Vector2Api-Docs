import { X } from "lucide-react";
import { lineOf } from "../../core/lines";
import type { Page } from "../../features/guides/model/catalog";

/** Keeps the list where the reader left it, and moves it only when the chosen page is out of sight. It runs before the
 *  page is drawn for the first time, so the train does not jump. */
const PLACE = `(function(l){try{l.scrollTop=+sessionStorage.pages||0}catch(e){}var c=l.querySelector('[aria-current]');
if(!c||!l.clientHeight)return;var at=c.offsetTop-l.scrollTop;if(at<60||at>l.clientHeight-90)l.scrollTop=c.offsetTop-170})(document.currentScript.previousElementSibling)`;

/** The menu: the line of this page with its stations. The other lines are closed and open with one click. */
export function Nav({ page, pages }: { page: Page; pages: Page[] }) {
  return (
    <aside id="nav">
      <div className="pages">
        <button className="mobile close" aria-label="Close navigation">
          <X />
        </button>
        {[...new Set(pages.map((p) => p.group))].map((group) => (
          <details key={group} className={"route line-" + lineOf(group)} open={group === page.group}>
            <summary>{group}</summary>
            <ol className="track">
              {pages
                .filter((d) => d.group === group)
                .map(({ id, title }) => (
                  <li key={id}>
                    <a href={id + ".html"} aria-current={page.id === id ? "page" : undefined}>
                      {page.id === id && <i className="train" aria-hidden="true" />}
                      {title}
                    </a>
                  </li>
                ))}
            </ol>
          </details>
        ))}
      </div>
      <script dangerouslySetInnerHTML={{ __html: PLACE }} />
    </aside>
  );
}
