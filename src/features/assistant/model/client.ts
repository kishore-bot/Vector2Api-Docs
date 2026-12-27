export type Status = { ready: boolean; label: string; model: string };
export type Guide = { title: string; section: string; url: string };
export type Reply = {
  answer: string;
  language: string;
  code: string;
  guides: Guide[];
};
export type Question = { page: string; question: string; code: string };

/** `null`: the page was opened as a file, so there is no server to ask. */
export async function status(): Promise<Status | null> {
  if (location.protocol === "file:") return null;
  return (await fetch("/api/status")).json();
}
export async function ask(question: Question): Promise<Reply | { error: string }> {
  const response = await fetch("/api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(question),
  });
  const data = await response.json();
  return response.ok ? data : { error: data.error };
}
