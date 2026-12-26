// WHAT WAS PICKED ON A PAGE (a branch, a time, a filter), kept until the site is closed or signed out of: a page opened again
// is as it was left. The key names the page, and the shop where it is one shop's.
import { useState } from "react";

const picks = new Map();
export const setPick = (key, value) => picks.set(key, value);
export const forgetPicks = () => picks.clear();

export function usePick(key, first) {
  const [value, setValue] = useState(() => (picks.has(key) ? picks.get(key) : first));
  const pick = (next) => {
    picks.set(key, next);
    setValue(next);
  };
  return [value, pick];
}
