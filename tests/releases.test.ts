// The year of releases as the page draws it: it must say what the text of the page says, and no more.
import { expect, test } from "bun:test";
import { renderToStaticMarkup as html } from "react-dom/server";
import { VERSIONS, YEAR } from "../src/features/guides/model/releases";
import { Releases } from "../src/features/guides/view/Releases";

test("a year has an update each month and features in April and October", () => {
  expect(YEAR.length).toBe(12);
  expect(YEAR.filter((m) => m.features).map((m) => m.name)).toEqual(["April", "October"]);
});

test("each version gets all corrections until the next one, then security only, so two overlap", () => {
  for (const one of VERSIONS) expect(one.all.months).toBe(6);
  for (const [i, next] of VERSIONS.slice(1).entries()) {
    const before = VERSIONS[i];
    expect(next.all.from).toBe(before.all.from + 6);
    expect(before.security!.from).toBe(next.all.from);
    expect(before.security!.months).toBe(6);
  }
});

test("both drawings are tables with words, so they read without script and without style", () => {
  const view = html(Releases());
  expect([...view.matchAll(/<table/g)].length).toBe(2);
  for (const needed of ["January", "December", "New features", "Monthly update", "All corrections", "Security only"])
    expect(view).toContain(needed);
  expect(view).not.toMatch(/\b20\d\d\b/);
});
