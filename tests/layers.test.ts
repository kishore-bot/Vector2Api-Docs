// The picture of the layers in "How it is built": four plates, each named in text.
import { expect, test } from "bun:test";
import { renderToStaticMarkup as html } from "react-dom/server";
import { Layers } from "../src/features/guides/view/Layers";

test("the four layers stand in the order of a request, each with its name as text", () => {
  const view = html(Layers());
  const names = [...view.matchAll(/<b>([^<]+)<\/b>/g)].map((m) => m[1]);
  expect(names).toEqual(["Python face", "Engine", "Modules", "Database"]);
  expect(view).toContain("<figure");
});
