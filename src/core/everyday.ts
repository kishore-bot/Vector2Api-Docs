/** What people say, and the words that the guides use for it. Only for questions, not for Ctrl+K. */
const SAYINGS: Record<string, string> = {
  "admin administrator": "permission role allow",
  "ai chatgpt claude gemini llm gpt": "model agent mcp",
  "answer reply response result return": "answer returns",
  "api endpoint url path": "route path",
  "auth authentication signin register signup account": "login sign-in sign user",
  "background async later": "job",
  "boss company customer organisation organization workspace": "tenant",
  "cloud s3 bucket": "storage",
  "connect connection": "url settings",
  "cors domain frontend react vue angular browser": "origin website cookie",
  "cron nightly night daily hourly schedule every": "schedule job",
  "crash broken fail failure": "error fault",
  "db postgres mysql sqlite mongo": "database",
  "delete remove gdpr forget privacy": "erase delete personal",
  "deploy docker kubernetes hosting production": "container release image build",
  "document pdf knowledge": "rag text source",
  "download export": "file download",
  "email mail": "mail message",
  "env environment credential apikey token safely hide": "secret",
  "feature toggle experiment": "flag feature",
  "github gitlab": "webhook",
  "google facebook oauth sso": "oidc outside provider login",
  "partner third-party client app share access on behalf of": "oauth login",
  "hide exclude": "dto-out answer field",
  "image picture photo avatar": "file upload",
  "immediately realtime live push chat": "live websocket session message",
  "memory keep remember fast": "cache",
  "microservice service": "service split",
  "money pay card stripe checkout": "payment",
  "near distance map place": "geo distance",
  "next pages paginate pagination": "page limit",
  "password": "password login secret",
  "permission access protect admins": "permission allow role",
  "rate throttle requests": "rate limit",
  "receive incoming callback": "webhook",
  "rename change alter": "migration column",
  "repeat retry again": "retries retry",
  "slow speed performance": "profiler slow",
  "test mock fake": "test fake",
  "translate translation german language": "language words",
  "tool tools": "tool mcp",
  "undo rollback revert": "undo step saga",
  "validate validation check": "rule check",
  "simultaneously conflict edit": "lock version",
  "log print": "logging",
};

const said = new Map<string, string[]>();
for (const [words, ours] of Object.entries(SAYINGS))
  for (const word of words.split(" ")) said.set(word, [...(said.get(word) ?? []), ...ours.split(" ")]);

/** Other words for one word of a question; empty for most. */
export const others = (word: string): string[] => said.get(word) ?? [];

/** The part of a word that "send", "sends", "sending" and "sent off" share. Rough, only to compare. */
export function root(word: string): string {
  for (const end of ["ations", "ation", "ing", "ies", "ied", "ed", "es", "er", "s", "e", "y"])
    if (word.endsWith(end) && word.length - end.length >= 3) {
      const cut = word.slice(0, -end.length);
      // "running" and "run"
      return /([bdgmnprt])\1$/.test(cut) && cut.length > 3 ? cut.slice(0, -1) : cut;
    }
  return word;
}
