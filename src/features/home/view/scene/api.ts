/** What the page asks of the 3D line. It is loaded after the page, so the page knows only this. */
import type { Station } from "../../model/track";

export type Request = { stations: Station[]; status: number };
export type Scene = {
  /** The wagon goes its way. `at`: how far it is at even steps of `time`. */
  run(request: Request, time: number, at: number[]): void;
  /** The end of a request, at once. */
  park(request: Request): void;
  drop(): void;
};
export type Mount = (stage: HTMLElement, first: Request, lost: () => void) => Promise<Scene | undefined>;
declare global {
  interface Window {
    line3d?: Mount;
  }
}
