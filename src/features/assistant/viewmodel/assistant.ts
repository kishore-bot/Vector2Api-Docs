import { state } from "../../../core/state";
import type { Question, Reply, Status } from "../model/client";

const MOST_CODE = 12000;
export type Service = {
  status(): Promise<Status | null>;
  ask(question: Question): Promise<Reply | { error: string }>;
};

/** Two ways to ask, made for the guide that is open. */
export function tips(page: string, title: string) {
  if (page === "index.html") return undefined;
  return [
    "Explain " + title + " in simple terms",
    "Show an example from this guide",
  ];
}

export class AssistantViewModel {
  /** The name of the provider, once it is known. */
  readonly provider = state("");
  readonly needsSetup = state(false);
  readonly canSend = state(false);
  readonly reply = state<Partial<Reply>>({});
  private ready = false;
  private busy = false;
  constructor(private service: Service) {}

  async refresh() {
    this.canSend.value = false;
    try {
      const status = await this.service.status();
      this.ready = Boolean(status?.ready);
      this.provider.value =
        status && this.ready
          ? status.label + " · " + status.model
          : "Vecto is offline";
    } catch {
      this.ready = false;
    }
    this.needsSetup.value = !this.ready;
    this.canSend.value = this.ready && !this.busy;
  }

  /** True when the question was sent. */
  async ask({ page, question, code }: Question) {
    if (!this.ready || this.busy || !question.trim()) return false;
    if (code.length > MOST_CODE) {
      this.say("Include at most 12,000 characters of code.");
      return false;
    }
    this.busy = true;
    this.canSend.value = false;
    this.say("Consulting the guides…");
    try {
      const got = await this.service.ask({ page, question: question.trim(), code });
      if ("error" in got) this.say(got.error);
      else this.reply.value = got;
    } catch {
      this.say("The docs server is unavailable. Reconnect and try again.");
    }
    this.busy = false;
    this.canSend.value = this.ready;
    return true;
  }
  private say(answer: string) {
    this.reply.value = { answer };
  }
}
