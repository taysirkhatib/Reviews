import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { REVIEWS_LIMIT, getReviews, onNewReview } from "../../../core/reviews";

const POLL_MS = 60000; // quick check for new reviews (a backup for Supabase Realtime); paused while hidden
const FULL_EVERY = 5; // every 5th check reloads the whole range, to pick up edits and deletions

const newestFirst = (a, b) => new Date(b.created_at) - new Date(a.created_at);
const iso = (date) => (date ? date.toISOString() : null);

// query: { from, to, branch } (branch: one branch id, or null for every branch the account may see)
function inRange(review, { from, to, branch }) {
  const created = new Date(review.created_at);
  return (!from || created >= from) && (!to || created < to) && (!branch || review.branch_id === branch);
}

// Does `outer` (what is loaded) contain all of `inner` (what is asked for)?
const covers = (outer, inner) =>
  (!outer.branch || outer.branch === inner.branch) &&
  (!outer.from || (inner.from && inner.from >= outer.from)) &&
  (!outer.to || (inner.to && inner.to <= outer.to));

// Adds or replaces rows by id, newest first.
function merge(rows, incoming) {
  const byId = new Map(rows.map((r) => [r.id, r]));
  incoming.forEach((r) => byId.set(r.id, r));
  return [...byId.values()].sort(newestFirst);
}

// THE DASHBOARD'S REVIEWS for a time range ({ from, to } from timeRange()) and branch (null = all).
// - A narrower range than the one loaded (30 days → 7 days, Today…, or one branch out of all branches)
//   is cut from memory: instant.
// - While a wider range loads, the previous reviews stay on screen (`refreshing` = show them dimmed).
// - Live: new reviews arrive through Supabase Realtime, plus a light check every minute that fetches only
//   reviews newer than the newest one shown (and a full reload every 5 minutes).
// - enabled: false loads nothing and stops listening (the tabs that show totals don't need every review,
//   see useDashboardStats); turned on again, it loads afresh, so nothing missed meanwhile is left out.
export default function useReviews(timeRange, branchId = null, enabled = true) {
  const range = useMemo(() => ({ ...timeRange, branch: branchId || null }), [timeRange, branchId]);
  // store: the rows loaded for store.range; complete = under the limit, so narrower ranges can be cut from it
  const [store, setStore] = useState(null);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");
  const storeRef = useRef(store);
  const fetchingRef = useRef(fetching);
  storeRef.current = store;
  fetchingRef.current = fetching;
  const request = useRef(0);
  const asleep = useRef(false); // was switched off since the last load

  const fetchRange = useCallback(async (target) => {
    const id = ++request.current;
    setFetching(true);
    const { data, error: loadError, truncated } = await getReviews(iso(target.from), iso(target.to), target.branch);
    if (id !== request.current) return; // a newer request replaced this one
    if (loadError) {
      console.error("BLEND: couldn't load reviews", loadError); // the screen shows a plain message
      setError(loadError.message);
    }
    else {
      setError("");
      setStore({ range: target, rows: data || [], complete: !truncated });
    }
    setFetching(false);
  }, []);

  useEffect(() => {
    if (!enabled) {
      asleep.current = true;
      request.current += 1; // drop a request still on its way
      setFetching(false);
      return;
    }
    const current = storeRef.current;
    if (asleep.current) {
      asleep.current = false;
      fetchRange(current && current.complete && covers(current.range, range) ? current.range : range);
      return;
    }
    if (current && current.complete && covers(current.range, range)) {
      request.current += 1; // drop any slower request for another range
      setFetching(false);
      setError("");
      return;
    }
    fetchRange(range);
  }, [range, enabled, fetchRange]);

  // Live updates. Nothing is checked while the tab is hidden or the computer sleeps; coming back checks at once.
  useEffect(() => {
    if (!enabled) return undefined;
    let tick = 0;
    const check = async () => {
      const current = storeRef.current;
      if (!current || fetchingRef.current || document.hidden) return;
      tick += 1;
      const { from, to, branch } = current.range;
      if (tick % FULL_EVERY === 0) {
        const { data, error: loadError, truncated } = await getReviews(iso(from), iso(to), branch);
        if (!loadError && storeRef.current === current) {
          setStore({ ...current, rows: data || [], complete: !truncated });
        }
      } else if (!to) {
        const newest = current.rows[0]?.created_at || iso(from);
        const { data, error: loadError } = await getReviews(newest, null, branch);
        if (!loadError && data?.length && storeRef.current === current) {
          const rows = merge(current.rows, data);
          setStore({ ...current, rows, complete: current.complete && rows.length < REVIEWS_LIMIT });
        }
      }
    };
    const timer = setInterval(check, POLL_MS);
    const onShow = () => !document.hidden && check();
    document.addEventListener("visibilitychange", onShow);
    const stopListening = onNewReview((review) =>
      setStore((s) => (s && inRange(review, s.range) ? { ...s, rows: merge(s.rows, [review]) } : s))
    );
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onShow);
      stopListening();
    };
  }, [enabled]);

  // What is on screen: the asked-for range once it's available, otherwise still the previous one.
  const shownRange = store && covers(store.range, range) ? range : store?.range || range;
  const reviews = useMemo(
    () => (store ? store.rows.filter((r) => inRange(r, shownRange)) : []),
    [store, shownRange]
  );

  const setContacted = useCallback(
    (id, contacted) =>
      setStore((s) => s && { ...s, rows: s.rows.map((r) => (r.id === id ? { ...r, contacted } : r)) }),
    []
  );

  return {
    reviews,
    shownRange,
    firstLoad: store === null,
    refreshing: fetching && store !== null,
    error,
    truncated: Boolean(store && !store.complete), // the period holds more than REVIEWS_LIMIT reviews
    reload: () => fetchRange(range),
    setContacted,
  };
}
