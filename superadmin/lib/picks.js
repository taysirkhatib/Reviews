// WHAT WAS PICKED ON A PAGE (a branch, a time, a filter), kept until the site is closed or signed out of: a page opened again
// is as it was left. The key names the page, and the shop where it is one shop's.
import { useState } from "react";
import { store } from "./store";

const picks = new Map();
export const setPick = (key, value) => picks.set(key, value);
// the preview of an AI report (popups/Report.jsx): { shop, branch, data and at (once it is written) }, or null
export const PREVIEW = store(null);
export const forgetPicks = () => {
  picks.clear();
  PREVIEW.set(null);
};

export function usePick(key, first) {
  const [value, setValue] = useState(() => (picks.has(key) ? picks.get(key) : first));
  const pick = (next) => {
    picks.set(key, next);
    setValue(next);
  };
  return [value, pick];
}
