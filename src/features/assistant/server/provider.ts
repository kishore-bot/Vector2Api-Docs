export type Provider = ReturnType<typeof provider>;
/** The AI service that the owner of this server has set up. */
export function provider() {
  const env = process.env;
  const kind = env.AI_PROVIDER?.trim() || "gemini";
  if (kind === "gemini") {
    const key = env.GEMINI_API_KEY?.trim() || "";
    return {
      kind,
      ready: !!key,
      key,
      label: "Gemini",
      model: env.GEMINI_MODEL || "gemini-3.5-flash-lite",
      endpoint: "",
    };
  }
  const model = env.AI_MODEL?.trim() || "";
  const endpoint = env.AI_ENDPOINT?.trim() || "";
  const url = URL.parse(endpoint);
  const local =
    url && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const ready = Boolean(
    kind === "compatible" &&
    model &&
    url &&
    !url.username &&
    !url.password &&
    !url.hash &&
    !url.search &&
    (url.protocol === "https:" || (url.protocol === "http:" && local)),
  );
  return {
    kind,
    ready,
    key: env.AI_API_KEY?.trim() || "",
    label: ready ? url!.host : "Compatible API",
    model,
    endpoint,
  };
}
export function status() {
  const { ready, label, model } = provider();
  return { ready, label, model };
}
