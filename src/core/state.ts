/** A value that views follow. A view model holds these and knows no page. */
export function state<T>(value: T) {
  const watchers = new Set<(value: T) => void>();
  return {
    get value() {
      return value;
    },
    set value(next: T) {
      value = next;
      for (const watcher of watchers) watcher(next);
    },
    /** Calls `watcher` now and after each change. Gives the way to stop. */
    watch(watcher: (value: T) => void) {
      watchers.add(watcher);
      watcher(value);
      return () => void watchers.delete(watcher);
    },
  };
}
export type State<T> = ReturnType<typeof state<T>>;
