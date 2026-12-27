import { state } from "../../../core/state";
import { call, type Answer } from "../model/orders";

const EMPTY = { status: "Response", body: "Send a request to see the result." };

export class DemoViewModel {
  readonly route = state<"get" | "list">("get");
  /** Nothing until the first choice or call: the page has its own first text. */
  readonly answer = state<Answer | undefined>(undefined);

  choose(route: string) {
    this.route.value = route === "list" ? "list" : "get";
    this.answer.value = EMPTY;
  }
  send(id: number) {
    this.answer.value = call(this.route.value, id);
  }
}
