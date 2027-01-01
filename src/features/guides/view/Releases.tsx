import type { CSSProperties } from "react";
import { VERSIONS, YEAR, type Span } from "../model/releases";

const Part = ({ span, kind, what }: { span?: Span; kind: string; what: string }) =>
  span ? (
    <td className={kind} style={{ gridColumn: `${span.from + 1} / span ${span.months}` }}>
      <span>{what}</span>
      <small>{span.told}</small>
    </td>
  ) : (
    <td className="none" />
  );

/** The year as a line with its stations, and below it how two versions overlap. Both are tables. */
export function Releases() {
  return (
    <div className="releases">
      <table className="year">
        <caption>A year of releases</caption>
        <thead>
          <tr>
            {YEAR.map(({ name, features }, i) => (
              <th key={name} scope="col" className={features ? "large" : undefined} style={{ "--i": i } as CSSProperties}>
                <abbr title={name}>{name.slice(0, 3)}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            {YEAR.map(({ name, features }) => (
              <td key={name} className={features ? "large" : undefined}>
                <span>{features ? "New features" : "Monthly update"}</span>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      <p className="key">A small station is a monthly update. A large one brings new features too.</p>
      <table className="overlap">
        <caption>How long two versions overlap</caption>
        <thead>
          <tr>
            <th scope="col">Version</th>
            <th scope="col">All corrections</th>
            <th scope="col">Security only</th>
          </tr>
        </thead>
        <tbody>
          {VERSIONS.map(({ name, all, security }, i) => (
            <tr key={name} style={{ "--i": i } as CSSProperties}>
              <th scope="row">{name}</th>
              <Part span={all} kind="all" what="All corrections" />
              <Part span={security} kind="security" what="Security only" />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
