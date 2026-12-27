import { X } from "lucide-react";

export function PreferencesView() {
  return (
    <dialog id="prefs">
      <div className="bar">
        Reading preferences
        <button aria-label="Close preferences">
          <X />
        </button>
      </div>
      <label>
        Glass effects
        <input type="checkbox" id="glass" />
      </label>
      <label>
        Reduce motion
        <input type="checkbox" id="still" />
      </label>
      <label>
        Larger article text
        <input id="large" type="checkbox" />
      </label>
    </dialog>
  );
}
