// The pages of the tutorial are made from the folders of `tutorial/`.
import { expect, test } from "bun:test";
import { pages } from "../src/features/tutorial/model/steps";

test("sample: a page has all its parts in order", async () => {
  const [one, two] = await pages("tests/sample/");
  expect([one.id, two.id]).toEqual(["tutorial-01", "tutorial-02"]);
  expect([one.title, two.title]).toEqual(["1. Install and start", "2. A table"]);
  const heads = (text: string) => [...text.matchAll(/^##? .+$/gm)].map((m) => m[0]);
  expect(heads(one.text)).toEqual(["# Step 1: Install and start", "## What you build", "## The code", "## Run it", "## How it works", "## If it does not work"]);
  expect(one.text).toContain("Built 01.");
  expect(one.text).toContain("Next: [Step 2: A table](tutorial-02.md)");
  expect(two.text).toContain("This was the last step");
});

test("sample: step 1 shows the main files and names the others", async () => {
  const [{ text }] = await pages("tests/sample/");
  expect(text).toContain("### app.py\n\n```python\napp = 1\n```");
  expect(text).toContain('### vector.toml\n\n```toml\n[app]\nname = "x"\n```');
  expect(text).toContain("### features/hello/unit.py");
  expect(text).toContain("`features/__init__.py` is an empty file.");
  expect(text).not.toContain("### Containerfile");
  expect(text).not.toContain("def test_x");
  expect(text).toMatch(/It also makes .*`\.gitignore`.*`Containerfile`/);
});

test("sample: later steps show what changes and what goes", async () => {
  const [, { text }] = await pages("tests/sample/");
  expect(text).toContain("Delete `features/hello`");
  expect(text).toContain("Delete `vector.toml`");
  // The file holds three backticks.
  expect(text).toContain('````python\nx = """\n```\n"""\n````');
});

test("sample: commands and calls as a reader types them", async () => {
  const [one, two] = await pages("tests/sample/");
  expect(one.text).toContain("```bash\nvector2 check\n```\n\n```text\nok\n```");
  expect(one.text).toContain("Start the app with `vector2 dev`");
  // The command before the app runs comes before that sentence, the call after it.
  expect(one.text.indexOf("vector2 check")).toBeLessThan(one.text.indexOf("Start the app with"));
  expect(one.text.indexOf("Start the app with")).toBeLessThan(one.text.indexOf("curl"));
  expect(one.text).toContain('The first answer.\n\n```bash\ncurl -k https://127.0.0.1:8443/hello\n```\n\n```text\nHTTP 200\n{"a":1}\n```');
  expect(two.text).toContain(`curl -k https://127.0.0.1:8443/tasks -H "Authorization: Bearer ann-token" -H "Content-Type: application/json" -d '{"title":"it'\\''s"}'`);
  expect(two.text).toContain('curl -k "https://127.0.0.1:8443/tasks?size=2&after=x" -H "Authorization: Bearer $TOKEN"');
  expect(two.text).toContain('"access_token": "eeeeeeeeeeeeeeeeeeee..."');
  expect(two.text).toContain("some words some words some words some words some words some words some words some words some words some words some words some words some words");
  expect(two.text).toContain("While this runs, do this in a third terminal:\n\n```bash\ncurl -k -X POST https://127.0.0.1:8443/tasks/1/finish -H \"Authorization: Bearer ann-token\"\n```");
  expect(two.text).toContain("line 39\n...");
  expect(two.text).not.toContain("line 40");
  expect(two.text).not.toContain("undefined");
});

test("sample: a missing file is named", async () => {
  expect(pages("tests/none/")).rejects.toThrow("tests/none/plan.toml");
});

test("the 14 steps of the site", async () => {
  const made = await pages();
  expect(made.length).toBe(14);
  for (const { id, text } of made) {
    expect([id, /undefined|\[object|\/mnt\/|\/opt\/|\/root\//.exec(text)?.[0]]).toEqual([id, undefined]);
    expect([id, text.includes("```bash")]).toEqual([id, true]);
  }
});
