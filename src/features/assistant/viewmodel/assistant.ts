import { state } from "../../../core/state";
import type { Status } from "../model/client";
import { type Event, type Guide, LIMITS, type Question, type Stage } from "../model/events";

const MOST_TURNS = 20;

export type Service = {
  status(): Promise<Status | null>;
  ask(question: Question, on: (event: Event) => void, signal: AbortSignal): Promise<void>;
};
export type Provider = { state: "looking" | "ready" | "offline"; name: string };
/** One question with what is known of its answer. */
export type Talk = {
  id: number;
  question: string;
  code: string;
  stage: Stage | "done" | "stopped" | "failed";
  text: string;
  guides: Guide[];
  /** What went wrong, or that the answer has no end. */
  note: string;
  /** Seconds until "Try again" makes sense. */
  after: number;
};
export const running = (talk?: Talk) =>
  !!talk && !["done", "stopped", "failed"].includes(talk.stage);

/** Two ways to ask, made for the guide that is open. */
export function tips(page: string, title: string) {
  if (page === "index.html") return undefined;
  return [
    "Explain " + title + " in simple terms",
    "Show an example from this guide",
  ];
}

/** The words beside the animation. After a while they say that a long wait is normal. */
export function waiting(stage: Talk["stage"], seconds: number) {
  switch (stage) {
    case "search":
      return "Searching the guides";
    case "think":
      if (seconds < 10) return "Thinking";
      if (seconds < 30) return "Thinking. A good answer can take a moment";
      return "Still thinking. The model is slow right now; you can stop and ask again";
    case "write":
      return "Writing";
    case "check":
      return "Checking the names in the code";
    case "again":
      return "A name was not in the guides. Writing it again";
    default:
      return "";
  }
}

export class AssistantViewModel {
  readonly provider = state<Provider>({ state: "looking", name: "" });
  readonly talks = state<Talk[]>([]);
  readonly canSend = state(false);
  readonly busy = state(false);
  /** Since the question was sent. */
  readonly seconds = state(0);
  /** Why a question was not sent. */
  readonly problem = state("");
  private stopper?: AbortController;
  private clock?: ReturnType<typeof setInterval>;
  private last = 0;
  constructor(private service: Service) {}

  async refresh() {
    if (this.provider.value.state !== "ready")
      this.provider.value = { state: "looking", name: "" };
    try {
      const status = await this.service.status();
      this.provider.value = status?.ready
        ? { state: "ready", name: status.label + " · " + status.model }
        : { state: "offline", name: "" };
    } catch {
      this.provider.value = { state: "offline", name: "" };
    }
    this.update();
  }

  /** Done when the answer of the last question is there. */
  ended: Promise<void> = Promise.resolve();

  /** True when the question was sent. */
  ask(page: string, question: string, code: string): boolean {
    question = question.trim();
    if (!this.canSend.value || !question || question.length > LIMITS.question) return false;
    if (code.length > LIMITS.code) {
      this.problem.value = `The code in the editor is too long: at most ${LIMITS.code.toLocaleString("en-US")} letters`;
      return false;
    }
    this.problem.value = "";
    const talk: Talk = {
      id: ++this.last, question, code, stage: "search", text: "", guides: [], note: "", after: 0,
    };
    const history = this.talks.value
      .filter((one) => one.stage === "done")
      .slice(-LIMITS.turns)
      .map((one) => ({ question: one.question, answer: one.text.slice(0, LIMITS.turn) }));
    this.talks.value = [...this.talks.value, talk].slice(-MOST_TURNS);
    this.seconds.value = 0;
    this.stopper = new AbortController();
    this.busy.value = true;
    this.update();
    this.ended = this.run({ page, question, code, history }, this.stopper);
    return true;
  }

  /** Asks the last question once more, in its old place. */
  async again(page: string) {
    // The server may have come back since.
    if (this.provider.value.state !== "ready") await this.refresh();
    const talk = this.talks.value.at(-1);
    if (!talk || running(talk) || talk.after || !this.canSend.value) return false;
    this.talks.value = this.talks.value.slice(0, -1);
    return this.ask(page, talk.question, talk.code);
  }
  stop() {
    this.stopper?.abort();
  }
  /** A new talk: the old questions are no longer sent along. */
  clear() {
    this.stop();
    this.problem.value = "";
    this.talks.value = [];
  }

  private async run(question: Question, stopper: AbortController) {
    this.tick();
    // After `stop` or `clear` an event of the old answer may still be on its way.
    const mine = (change: Partial<Talk>) => {
      if (this.stopper === stopper) this.change(change);
    };
    try {
      await this.service.ask(question, (event) => !stopper.signal.aborted && this.take(event), stopper.signal);
    } catch {
      if (stopper.signal.aborted) mine({ stage: "stopped", note: "You stopped this answer." });
      else {
        const some = this.talks.value.at(-1)?.text;
        mine({
          stage: "failed",
          note: some
            ? "The connection was cut in the middle of the answer."
            : "The docs server does not answer. Is it still running?",
        });
        void this.refresh();
      }
    }
    if (stopper.signal.aborted) mine({ stage: "stopped", note: "You stopped this answer." });
    if (this.stopper !== stopper) return;
    this.stopper = undefined;
    this.busy.value = false;
    this.update();
  }

  private take(event: Event) {
    const talk = this.talks.value.at(-1);
    if (!talk) return;
    if (event.type === "text") this.change({ text: talk.text + event.text });
    else if (event.type === "stage")
      this.change({
        stage: event.stage,
        guides: event.guides ?? talk.guides,
        text: event.stage === "again" ? "" : talk.text,
      });
    else if (event.type === "done")
      this.change({
        stage: "done",
        text: event.text,
        guides: event.guides,
        note: event.cut ? "This answer was cut off. Ask for the rest, or ask a shorter question." : "",
      });
    // What was written before the fault stays.
    else this.change({ stage: "failed", note: event.error, after: event.after ?? 0 });
  }

  /** Changes the newest talk. */
  private change(change: Partial<Talk>) {
    const talks = this.talks.value;
    const talk = talks.at(-1);
    if (talk) this.talks.value = [...talks.slice(0, -1), { ...talk, ...change }];
  }
  private update() {
    this.canSend.value = this.provider.value.state === "ready" && !this.busy.value;
  }
  /** Counts while an answer is made, and then down to the next try. */
  private tick() {
    clearInterval(this.clock);
    this.clock = setInterval(() => {
      const after = this.talks.value.at(-1)?.after ?? 0;
      if (this.busy.value) this.seconds.value++;
      else if (after > 0) this.change({ after: after - 1 });
      else clearInterval(this.clock);
    }, 1000);
  }
}
