// WHAT THE PAGES SHOW, kept by key. A page opened before shows at once what it had and asks again quietly; what is on
// screen is asked again every minute, when the window is opened again, and after every change (refresh).
import { useCallback, useSyncExternalStore } from "react";
import { ask, call } from "./api";

const FRESH = 15000; // ms an answer is good enough when a page opens
const EVERY = 60000;
const FORGET = 10 * EVERY; // what no page showed for this long is dropped
const NOTHING = { data: undefined, error: null };
const kept = new Map(); // key → { now: { data, error }, at, load, turn, watchers }

async function askAgain(entry) {
  const turn = ++entry.turn;
  entry.at = Date.now();
  const { data, error } = await entry.load();
  if (turn !== entry.turn) return; // asked again meanwhile: only the newest answer counts
  // an error leaves on screen what was there
  entry.now = error ? { data: entry.now.data, error } : { data, error: null };
  if (error) entry.at = 0;
  entry.watchers.forEach((changed) => changed());
}

function askStale(age) {
  if (document.hidden) return;
  for (const [key, entry] of kept) {
    const old = Date.now() - entry.at;
    if (entry.watchers.size) old > age && askAgain(entry);
    else if (old > FORGET) kept.delete(key);
  }
}
setInterval(() => askStale(EVERY / 2), EVERY);
document.addEventListener("visibilitychange", () => askStale(FRESH));

// "Try again" under what couldn't load, and by itself when the internet is back: the grey lines show again, then the answer
export function tryAgain() {
  for (const entry of kept.values()) {
    if (!entry.now.error) continue;
    entry.now = { data: entry.now.data, error: null };
    entry.watchers.forEach((changed) => changed());
    if (entry.watchers.size) askAgain(entry);
  }
}
window.addEventListener("online", tryAgain);

// { data, error } of what `load` answers; `data` is undefined until the first answer. Without a key nothing is asked.
export function useAsk(key, load) {
  let entry = kept.get(key);
  if (key && !entry) kept.set(key, (entry = { now: NOTHING, at: 0, turn: 0, watchers: new Set() }));
  if (key) entry.load = load;
  const watch = useCallback(
    (changed) => {
      const mine = kept.get(key);
      if (!mine) return () => {};
      mine.watchers.add(changed);
      if (Date.now() - mine.at > FRESH) askAgain(mine);
      return () => mine.watchers.delete(changed);
    },
    [key]
  );
  return useSyncExternalStore(watch, () => kept.get(key)?.now || NOTHING);
}

// After a change: everything kept is old, and what is on screen is asked again now. Resolves when that is there.
export function refresh() {
  const asked = [];
  for (const entry of kept.values()) {
    if (entry.watchers.size) asked.push(askAgain(entry));
    else entry.at = Math.min(entry.at, Date.now() - FRESH - 1);
  }
  return Promise.all(asked);
}

// call() and ask() of api.js for what changes something: they answer once the page shows the change, so nothing old is left
// behind a pop-up that closes. (Not longer than a moment: a slow page doesn't hold it open.)
const MOMENT = 1500; // ms
const thenRefresh = async (asked) => {
  const answer = await asked;
  if (!answer.error) await Promise.race([refresh(), new Promise((resolve) => setTimeout(resolve, MOMENT))]);
  return answer;
};
export const change = (name, args) => thenRefresh(call(name, args));
export const changeLogin = (body) => thenRefresh(ask("admin-accounts", body));

// Signing out: nothing of this account stays in the page.
export function forgetAll() {
  for (const entry of kept.values()) entry.turn++;
  kept.clear();
}
