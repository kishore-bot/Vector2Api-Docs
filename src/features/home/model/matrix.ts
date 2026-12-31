import { flow, type Quickstart } from "./home";

/** A dot face, 5 wide and 7 high (8 with a descender): a column in two hex digits, the lowest bit on top. */
const FACE: Record<string, string> = {
  " ": "0000000000", '"': "0007000700", "(": "001c224100", ")": "0041221c00",
  "/": "2010080402", "0": "3e4141413e", "2": "4261514946", ":": "0036360000",
  E: "7f49494941", G: "3e4149497a", T: "01017f0101", "{": "0008364100", "}": "0041360800",
  a: "2054545478", b: "7f48444438", c: "3844444420", d: "384444487f", e: "3854545418",
  g: "18a4a4a47c", h: "7f08040478", i: "00447d4000", k: "7f10284400", l: "00417f4000",
  m: "7c04180478", n: "7c08040478", o: "3844444438", p: "fc24242418", r: "7c08040408",
  s: "4854545420", t: "043f444020", u: "3c4040207c", y: "1ca0a0a07c",
};

/** One line of text as a path of dots: each dot is a line of no length with a round end.
 *  `size`: the distance of two dots; a larger one needs a wider line. */
function line(text: string, top: number, size = 1) {
  let path = "";
  [...text].forEach((letter, at) => {
    const face = FACE[letter];
    if (!face) throw Error(`The dot face has no "${letter}"`);
    for (let x = 0; x < 5; x++) {
      const column = parseInt(face.slice(x * 2, x * 2 + 2), 16);
      for (let y = 0; y < 8; y++)
        if (column & (1 << y)) path += `M${(at * 6 + x) * size + 2.5} ${top + y * size + 0.5}h0`;
    }
  });
  return path;
}

/** The whole screen: one path for each step of `flow`, and its size in dots. */
export function screen({ method, path, status, body }: Quickstart) {
  // Split after the colon: the whole JSON is too wide for a phone.
  const cut = body.indexOf(":") + 1 || body.length;
  const answer = [body.slice(0, cut), body.slice(cut)];
  const request = [method, path];
  const texts = [...request, ...flow.map((step) => step.screen), ...answer];
  const width = Math.max(...texts.map((text) => text.length * 6), status.length * 12) + 3;
  const parts = flow.map((step, i) => (step.screen ? line(step.screen, 23 + (i - 1) * 10) : ""));
  parts[0] = line(method, 2) + line(path, 11);
  parts[parts.length - 1] = line(answer[0], 84) + line(answer[1], 93);
  // The status has larger dots, so it is a path of its own, shown with the answer.
  return { parts, status: line(status, 66, 2), width, height: 103 };
}
