// ONE VALUE THAT SEVERAL PARTS SHOW: the open pop-up, the short note at the bottom, who is signed in
import { useSyncExternalStore } from "react";

export function store(value) {
  const watchers = new Set();
  const get = () => value;
  const watch = (changed) => {
    watchers.add(changed);
    return () => watchers.delete(changed);
  };
  return {
    get,
    set(next) {
      value = next;
      watchers.forEach((changed) => changed());
    },
    use: () => useSyncExternalStore(watch, get),
  };
}
