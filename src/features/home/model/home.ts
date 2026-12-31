/** What a newcomer needs after the tutorial, the most needed first. */
export const paths = [
  ["handlers", "Handlers", "A handler is a method of a unit. The decorator says how it is called."],
  ["modules", "Modules", "A database, a CSV reader or an AI gateway is a module that you add when you need it."],
  ["studio", "Vector Studio", "Send a request to your running app from inside VS Code."],
];

/** The way of the request below, as architecture.md tells it. `finds` is what this step gives. */
export const flow: { name: string; finds?: string; text: string }[] = [
  { name: "Request", text: "curl sends the request to the server that vector2 dev started." },
  { name: "Read", finds: "HTTP/3, 2 or 1.1", text: "The transport reads HTTP/3, HTTP/2 or HTTP/1.1." },
  { name: "Route", finds: "Greetings.hello", text: "The engine finds the route: the method hello of the class Greetings." },
  {
    name: "Checks",
    finds: "public",
    text: "It checks the credentials, the places and the rate limits. This method is public, so it needs no caller. A refused request costs no Python, unless the app has a method that rewrites such errors.",
  },
  { name: "Python", finds: "runs the handler", text: "The job goes to the Python thread, which runs guards, providers and the handler." },
  { name: "Answer", text: "The answer goes back as JSON." },
];

export type Quickstart = {
  install: string;
  method: string;
  path: string;
  status: string;
  body: string;
};

/** The install command and the first request, out of the first guide: they cannot drift from it. */
export function quickstart(start: string): Quickstart {
  const text = start.replaceAll("\r\n", "\n");
  const install = text.match(/## Install[\s\S]*?```bash\n([\s\S]*?)\n```/)?.[1];
  const request = text.match(/```http\n(\S+) (\S+) -> (\d+) (.*)\n/);
  if (!install || !request) throw Error("start.md: the install block or the first request is gone");
  const [, method, path, status, body] = request;
  return { install, method, path, status, body };
}
