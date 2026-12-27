import { state } from "../../../core/state";
/** Which step of the first request is open. */
export class StepsViewModel {
  readonly open = state("0");
}
