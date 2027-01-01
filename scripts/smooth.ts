/**
 * How smooth the site is on a slow computer: three pages are loaded and scrolled from top to bottom in 5 s, in Edge
 * with the processor slowed down 4 times and no cache.
 *
 * bun scripts/smooth.ts http://127.0.0.1:3100 PROFILE_FOLDER [ROUNDS]
 *
 * PROFILE_FOLDER is an empty folder that the browser may fill. Only the browser that this script starts is closed.
 * Bytes are counted as they come over the wire. `serve.ts` does not compress.
 */
export {};
const [base, profile, rounds = "3"] = process.argv.slice(2);
if (!base || !profile) throw Error("usage: bun scripts/smooth.ts URL PROFILE_FOLDER [ROUNDS]");

const EDGE = process.env.EDGE ?? "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PAGES = ["index.html", "database.html", "book-04-engine.html"];
const port = 9300 + Math.floor(Math.random() * 600);

const browser = Bun.spawn(
  [EDGE, "--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run",
    "--disable-extensions", "--window-size=1440,900", "about:blank"],
  { stdout: "ignore", stderr: "ignore" },
);

type Reply = Record<string, any>;

async function connect() {
  for (let i = 0; i < 100; i++) {
    const list: Reply[] = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json()).catch(() => []);
    const page = list.find((one) => one.type === "page");
    if (page) return page.webSocketDebuggerUrl as string;
    await Bun.sleep(100);
  }
  throw Error("Edge did not open its debugging port");
}

const socket = new WebSocket(await connect());
await new Promise((open) => (socket.onopen = open));
let last = 0;
const waiting = new Map<number, (reply: Reply) => void>();
const events: ((method: string, params: Reply) => void)[] = [];
socket.onmessage = ({ data }) => {
  const message = JSON.parse(String(data));
  if (message.id) waiting.get(message.id)!(message);
  else for (const hear of events) hear(message.method, message.params);
};
async function send(method: string, params: Reply = {}) {
  const id = ++last;
  const reply = await new Promise<Reply>((done) => {
    waiting.set(id, done);
    socket.send(JSON.stringify({ id, method, params }));
  });
  waiting.delete(id);
  if (reply.error) throw Error(method + ": " + reply.error.message);
  return reply.result;
}
const run = async (expression: string) =>
  (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;

const requests = new Map<string, { url: string; bytes: number }>();
events.push((method, params) => {
  if (method === "Network.requestWillBeSent") requests.set(params.requestId, { url: params.request.url, bytes: 0 });
  if (method === "Network.loadingFinished") {
    const one = requests.get(params.requestId);
    if (one) one.bytes = params.encodedDataLength;
  }
});

await send("Page.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Emulation.setCPUThrottlingRate", { rate: 4 });
// Layout shift and long tasks are collected from the first moment of each page.
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `window.__shift = 0; window.__tasks = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) __shift += e.value; })
      .observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) __tasks.push([e.startTime, e.duration]); })
      .observe({ type: "longtask", buffered: true });`,
});

async function measure(name: string) {
  requests.clear();
  const loaded = new Promise<void>((done) => {
    events.push(function once(method) {
      if (method === "Page.loadEventFired") {
        events.splice(events.indexOf(once), 1);
        done();
      }
    });
  });
  await send("Page.navigate", { url: `${base}/${name}` });
  await loaded;
  await Bun.sleep(3000);
  const size = [...requests.values()];
  const bytes = size.reduce((sum, one) => sum + one.bytes, 0);
  const fonts = size.filter((one) => one.url.endsWith(".woff2")).reduce((sum, one) => sum + one.bytes, 0);
  const way: number = await run("scrollTo(0, 0), document.documentElement.scrollHeight - innerHeight");
  await run(`window.__frames = []; window.__start = performance.now();
    (function tick(at) { __frames.push(at); window.__tick = requestAnimationFrame(tick); })(performance.now())`);
  await send("Input.synthesizeScrollGesture", {
    x: 700, y: 450, yDistance: -way, speed: Math.max(50, Math.round(way / 5)), gestureSourceType: "mouse",
  });
  const got = await run(`cancelAnimationFrame(__tick); (() => {
    const gaps = __frames.slice(1).map((at, i) => at - __frames[i]);
    const time = __frames.at(-1) - __frames[0];
    return { fps: gaps.length / time * 1000, longest: Math.max(...gaps), slow: gaps.filter((g) => g > 50).length,
      longTasks: __tasks.length, scrollTasks: __tasks.filter(([at]) => at > __start).length, shift: __shift,
      scrolled: scrollY };
  })()`);
  return { ...got, way, kb: bytes / 1024, kbNoFonts: (bytes - fonts) / 1024, files: size.map((one) => one.url.split("/").pop()) };
}

const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

try {
  console.log("page | frames/s | longest ms | frames>50ms | long tasks (scroll) | shift | KB (without fonts) | px");
  for (const name of PAGES) {
    const all: Awaited<ReturnType<typeof measure>>[] = [];
    for (let i = 0; i < Number(rounds); i++) all.push(await measure(name));
    const of = (key: "fps" | "longest" | "slow" | "longTasks" | "scrollTasks" | "shift" | "kb" | "kbNoFonts" | "way") =>
      median(all.map((one) => one[key]));
    console.log(
      [name, of("fps").toFixed(1), `${of("longest").toFixed(0)} (worst ${Math.max(...all.map((a) => a.longest)).toFixed(0)})`,
        of("slow"), `${of("longTasks")} (${of("scrollTasks")})`, of("shift").toFixed(3),
        `${of("kb").toFixed(0)} (${of("kbNoFonts").toFixed(0)})`, of("way")].join(" | "),
    );
    console.log("  loaded:", all[0].files.join(" "));
  }
} finally {
  await send("Browser.close").catch(() => browser.kill());
  await browser.exited;
}
