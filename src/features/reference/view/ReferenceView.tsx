import { ChevronRight } from "lucide-react";
import { symbols } from "../model/symbols";
export function ReferenceView() {
  return (
    <section className="symbols">
      <label>
        Filter symbols
        <input type="search" placeholder="Try @query or database" id="filter" />
      </label>
      <p role="status" id="count">
        {symbols.length} symbols
      </p>
      {symbols.map(([name, group, desc, link]) => (
        <a key={name} href={link + ".html"}>
          <code>{name}</code>
          <span>{desc}</span>
          <small>{group}</small>
          <ChevronRight />
        </a>
      ))}
    </section>
  );
}
