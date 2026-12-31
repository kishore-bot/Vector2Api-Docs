import { state } from "../../../core/state";

/** Runs something a little later, and gives back how to call that off. */
export type Later = (run: () => void) => () => void;

const soon: Later = (run) => {
  const timer = setTimeout(run, 850);
  return () => clearTimeout(timer);
};

/** Which step of the request the display stands at. It starts complete. */
export class DisplayViewModel {
  readonly at;
  private stop = () => {};
  constructor(
    private steps: number,
    private later: Later = soon,
  ) {
    this.at = state(steps - 1);
  }
  private show(step: number) {
    this.at.value = Math.min(Math.max(step, 0), this.steps - 1);
  }
  /** A step by hand: the play ends. */
  go(step: number) {
    this.stop();
    this.show(step);
  }
  /** Plays the whole way. `calm`: no movement, so it stands complete at once. */
  send(calm: boolean) {
    this.go(calm ? this.steps - 1 : 0);
    if (!calm) this.play();
  }
  /** One step on. After the answer it starts again at the request. */
  next() {
    this.go(this.at.value >= this.steps - 1 ? 0 : this.at.value + 1);
  }
  private play() {
    if (this.at.value >= this.steps - 1) return;
    this.stop = this.later(() => {
      this.show(this.at.value + 1);
      this.play();
    });
  }
}
