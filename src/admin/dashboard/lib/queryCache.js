import { useEffect, useReducer, useRef } from "react";
import { onAuthChange } from "../../../core/auth";
import { onNewReview, onReviewsDeleted } from "../../../core/reviews";

// THE DASHBOARD'S MEMORY of what it loaded (a list's totals, one page of it…), by key, while the dashboard is
// open. A screen opened again shows what it kept at once and refreshes it quietly; the same request asked for
// twice runs once; one nobody waits for any more (another filter, another tab) is cancelled. New reviews
// (Realtime, and a check every minute while the page is shown) refresh what is on screen once a burst
// settles. Everything is forgotten when another account signs in (or out) or reviews are deleted.

const FRESH_MS = 15000; // a kept answer this young isn't asked for again when a screen opens
const POLL_MS = 60000; // a backup for Realtime: what is on screen is checked again (not while hidden)
const SETTLE_MS = 1200; // a burst of new reviews refreshes once
const MAX_KEPT = 300;

const entries = new Map(); // key → { data, error, at, stale, promise, controller, holders }
const watchers = new Map(); // key → Set of re-render callbacks (screens showing it)
const refreshers = new Map(); // key → asks for it again (while a screen shows it)
const resetListeners = new Set();
let epoch = 0; // goes up on every reset: answers to requests made before it are dropped

const notify = (key) => watchers.get(key)?.forEach((callback) => callback());

// Loads key with fetcher(signal) → { data, error }, or joins the load already running for it.
export function load(key, fetcher) {
  const entry = entries.get(key) || { holders: 0 };
  if (entry.promise) return entry.promise;
  const controller = new AbortController();
  const started = epoch;
  entry.controller = controller;
  entry.promise = Promise.resolve()
    .then(() => fetcher(controller.signal))
    .catch((error) => ({ data: null, error }))
    .then((result) => {
      if (started !== epoch || entries.get(key) !== entry) return result; // reset meanwhile
      entry.promise = null;
      entry.controller = null;
      if (controller.signal.aborted || result.error?.aborted) return result;
      if (result.error) entry.error = result.error;
      else Object.assign(entry, { data: result.data, error: null, at: Date.now(), stale: false });
      notify(key);
      return result;
    });
  entries.set(key, entry);
  trim();
  notify(key);
  return entry.promise;
}

// Starts loading in the background, unless it is kept and fresh (the dashboard warming up the next tab).
export function prefetch(key, fetcher) {
  const entry = entries.get(key);
  if (entry?.promise || (entry?.data !== undefined && !entry.stale && Date.now() - entry.at < FRESH_MS)) return entry.promise || Promise.resolve(entry);
  return load(key, fetcher);
}

export const peek = (key) => entries.get(key)?.data;

// The first kept row (in any kept list of rows) that passes test, or null: a review picked on screen, as it is now.
export function findKept(test) {
  for (const entry of entries.values()) {
    if (!Array.isArray(entry.data)) continue;
    const found = entry.data.find(test);
    if (found) return found;
  }
  return null;
}

// Changes what is kept, everywhere: change(key, data) → new data (or the same). For instant ticks.
export function patch(change) {
  entries.forEach((entry, key) => {
    if (entry.data === undefined) return;
    const next = change(key, entry.data);
    if (next === entry.data) return;
    entry.data = next;
    notify(key);
  });
}

// Marks everything kept as out of date and asks again for what is on screen now.
export function refreshAll() {
  entries.forEach((entry) => {
    entry.stale = true;
  });
  refreshers.forEach((refresh) => refresh());
}

// Calls back when everything kept was forgotten (another account, deleted reviews): for screens with their own memory.
export function onReset(callback) {
  resetListeners.add(callback);
  return () => resetListeners.delete(callback);
}

// Forget everything kept (a branch was deleted with its reviews).
export const forgetKept = () => reset();

function reset() {
  epoch += 1;
  entries.forEach((entry) => entry.controller?.abort());
  entries.clear();
  resetListeners.forEach((callback) => callback());
  refreshers.forEach((refresh, key) => {
    entries.set(key, { holders: watchers.get(key)?.size || 0 });
    refresh();
  });
}

// The oldest answers nobody shows go first.
function trim() {
  if (entries.size <= MAX_KEPT) return;
  for (const [key, entry] of entries) {
    if (entries.size <= MAX_KEPT) break;
    if (!watchers.has(key) && !entry.promise) entries.delete(key);
  }
}

// ── Live: new reviews and a check every minute refresh what is on screen ───────────────────────────────
let stopLive = null;
function startLive() {
  if (stopLive) return;
  let timer = null;
  const stopNew = onNewReview(() => {
    clearTimeout(timer);
    timer = setTimeout(refreshAll, SETTLE_MS);
  });
  const poll = setInterval(() => !document.hidden && refreshAll(), POLL_MS);
  const onShow = () => {
    if (document.hidden) return;
    refreshers.forEach((refresh, key) => {
      if (Date.now() - (entries.get(key)?.at || 0) > POLL_MS) refresh();
    });
  };
  document.addEventListener("visibilitychange", onShow);
  stopLive = () => {
    clearTimeout(timer);
    stopNew();
    clearInterval(poll);
    document.removeEventListener("visibilitychange", onShow);
    stopLive = null;
  };
}

// Forget everything when reviews are deleted, or another account signs in (its lists aren't this one's).
onReviewsDeleted(reset);
let account;
onAuthChange((session) => {
  const id = session?.user?.id || null;
  if (account !== undefined && id !== account) reset();
  account = id;
});

// A SCREEN'S DATA: { data, error, loading, refreshing, previous, reload }.
// key: what to show (null: nothing yet); fetcher(signal) → { data, error }. What is kept shows at once (and is
// refreshed quietly when older than a few seconds). While a new key loads for the first time, the last data
// shown stays, with previous: true (shown dimmed), so changing a filter or page never flashes empty.
export function useQuery(key, fetcher) {
  const [, rerender] = useReducer((n) => n + 1, 0);
  const latest = useRef(fetcher);
  latest.current = fetcher;
  const shown = useRef(undefined);

  useEffect(() => {
    if (!key) return undefined;
    const entry = entries.get(key) || { holders: 0 };
    entries.set(key, entry);
    entry.holders += 1;
    const refresh = () => load(key, (signal) => latest.current(signal));
    refreshers.set(key, refresh);
    if (!watchers.has(key)) watchers.set(key, new Set());
    watchers.get(key).add(rerender);
    startLive();
    if (entry.data === undefined || entry.stale || Date.now() - entry.at > FRESH_MS) refresh();
    rerender();
    return () => {
      const set = watchers.get(key);
      set?.delete(rerender);
      if (set && !set.size) {
        watchers.delete(key);
        refreshers.delete(key);
      }
      const current = entries.get(key);
      if (current) {
        current.holders -= 1;
        // nobody waits for it any more: cancel it (another filter or tab was picked meanwhile)
        if (current.holders <= 0 && current.promise && current.data === undefined) {
          current.controller?.abort();
          entries.delete(key);
        }
      }
      if (!watchers.size) stopLive?.();
    };
  }, [key]);

  const entry = key ? entries.get(key) : null;
  const data = entry?.data;
  if (data !== undefined) shown.current = data;
  return {
    data: data !== undefined ? data : shown.current,
    previous: data === undefined && shown.current !== undefined, // the last key's data, while this one loads
    loading: Boolean(key) && data === undefined && !entry?.error,
    refreshing: Boolean(entry?.promise),
    error: entry?.error && !entry?.promise ? entry.error : null,
    reload: () => key && load(key, (signal) => latest.current(signal)),
  };
}
