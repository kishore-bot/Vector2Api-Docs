type Used = { title: string; section: string; url: string };
/** The guides that an agent says it used. Only links to our own pages. */
function guidesOf(given: unknown): Used[] | undefined {
  if (!Array.isArray(given)) return undefined;
  return given
    .filter(
      (one) =>
        typeof one?.title === "string" &&
        typeof one.section === "string" &&
        typeof one.url === "string" &&
        /^[\w-]+\.html(#[\w-]+)?$/.test(one.url),
    )
    .slice(0, 8)
    .map(({ title, section, url }) => ({ title, section, url }));
}

/**
 * Reads the text of the provider. `undefined`: the answer was cut off.
 * Throws when it is not an answer at all.
 */
// The two services answer in different shapes, and every field is checked below.
export function readAnswer(result: any, compatible: boolean) {
  const text = compatible
    ? result.choices?.[0]?.message?.content
    : result.candidates?.[0]?.content?.parts
        ?.filter((p: { thought?: boolean }) => !p.thought)
        .map((p: { text: string }) => p.text)
        .join("");
  if (
    !text ||
    typeof text !== "string" ||
    (!compatible && result.candidates[0].finishReason !== "STOP") ||
    result.choices?.[0]?.finish_reason === "length"
  )
    return undefined;
  let parsed;
  try {
    parsed = JSON.parse(
      text.trim().replace(/^```json\s*([\s\S]*)```$/i, "$1"),
    );
  } catch {
    if (!compatible) throw Error();
    const block = text.match(/```(\w*)\s*\n([\s\S]*?)```/);
    parsed = {
      answer: block
        ? text.replace(block[0], "").trim() || "Review this example."
        : text,
      language: block?.[1] || "text",
      code: block?.[2] || "",
    };
  }
  const { answer, language, code } = parsed;
  if (
    typeof answer !== "string" ||
    !answer.trim() ||
    typeof code !== "string" ||
    typeof language !== "string"
  )
    throw Error();
  return { answer, language, code, guides: guidesOf(parsed.guides) };
}
