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
