import { state, type State } from "../../../core/state";
import { names, save, type Preference } from "../model/preferences";

export class PreferencesViewModel {
  readonly on = {} as Record<Preference, State<boolean>>;
  constructor(
    active: (name: Preference) => boolean,
    private store = save,
  ) {
    for (const name of names) this.on[name] = state(active(name));
  }
  set(name: Preference, on: boolean) {
    this.on[name].value = on;
    this.store(name, on);
  }
  toggle(name: Preference) {
    this.set(name, !this.on[name].value);
  }
}
