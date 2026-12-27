// The rules of the folders. Without a test they would be broken in a month.
import { expect, test } from "bun:test";
import { posix } from "node:path";

const files = [...new Bun.Glob("**/*.{ts,tsx}").scanSync("src")].map((f) =>
  f.replaceAll("\\", "/"),
);
const imports = new Map(
  await Promise.all(
    files.map(async (file) => {
      const text = await Bun.file("src/" + file).text();
      const own = [...text.matchAll(/(?:from|import)\s+"(\.[^"]+)"/g)].map((m) =>
        posix.join(posix.dirname(file), m[1]),
      );
      return [file, { text, own }] as const;
    }),
  ),
);
const part = (path: string) => path.split("/");
function broken(rule: (file: string, target: string) => boolean) {
  return [...imports].flatMap(([file, { own }]) =>
    own.filter((target) => rule(file, target)).map((t) => file + " -> " + t),
  );
}

test("features do not know each other: the app connects them", () => {
  const wrong = broken((file, target) => {
    const [a, one] = part(file),
      [b, other] = part(target);
    return a === "features" && b === "features" && one !== other;
  });
  expect(wrong).toEqual([]);
});

test("core knows no feature, and nothing but the app knows the app", () => {
  const wrong = broken((file, target) => {
    const from = part(file)[0],
      to = part(target)[0];
    return (from === "core" && to !== "core") || (from !== "app" && to === "app");
  });
  expect(wrong).toEqual([]);
});

test("a model knows no view model and no view, a view model knows no view", () => {
  const wrong = broken((file, target) => {
    const from = part(file)[2],
      to = part(target)[2];
    return (
      (from === "model" && (to === "viewmodel" || to === "view")) ||
      (from === "viewmodel" && to === "view")
    );
  });
  expect(wrong).toEqual([]);
});

test("a view model never touches the page", () => {
  const wrong = [...imports]
    .filter(([file, { text, own }]) => {
      if (!file.includes("/viewmodel/")) return false;
      return (
        own.some((target) => target.endsWith("core/dom")) ||
        /\b(document|window|localStorage|location)\./.test(text)
      );
    })
    .map(([file]) => file);
  expect(wrong).toEqual([]);
});
