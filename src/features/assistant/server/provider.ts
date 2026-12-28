export type Provider = ReturnType<typeof provider>;
/** The AI service that the owner of this server has set up. */
export function provider() {
  const env = process.env;
  const nvidia = env.NVIDIA_API_KEY?.trim() || "";
  // One key is enough for Nemotron. AI_PROVIDER chooses another service.
  if (nvidia && !env.AI_PROVIDER?.trim())
    return {
      kind: "compatible",
      ready: true,
      key: nvidia,
      label: "NVIDIA",
      model: env.NVIDIA_MODEL?.trim() || "nvidia/nemotron-3.5-super-vl-120b-a12b",
      endpoint: "https://integrate.api.nvidia.com/v1/chat/completions",
      thinks: true,
    };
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
      thinks: false,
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
    thinks: false,
  };
}
export function status() {
  const { ready, label, model } = provider();
  return { ready, label, model };
}
