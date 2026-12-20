import { useCallback, useEffect, useRef, useState } from "react";
import { getLatest, getStats, onNewReview } from "../../../core/reviews";
import { previousRange } from "../lib/stats";

const POLL_MS = 60000; // a backup for Supabase Realtime; paused while the tab is hidden
const SETTLE_MS = 1200; // a burst of new reviews is counted once, after it settles
const LATEST = 6; // newest comments on Overview
const WAITING = 4; // newest customers to call on Overview

const iso = (date) => (date ? date.toISOString() : null);

// THE DASHBOARD'S TOTALS for a time range ({ from, to }) and branch (null = every branch the account may see):
// the numbers from the database (supabase/dashboard.sql), the same for the period before (for the changes),
// the newest comments and the newest customers still to call. Small answers, so it is quick however many
// reviews there are. New reviews update it on their own (Realtime, and a check every minute), quietly: only a
// new range or branch dims the page or shows an error. missing: the database doesn't have dashboard_stats yet (dashboard.sql not
// run): the dashboard then counts in the browser from every review, the old way.
export default function useDashboardStats(range, branchId = null) {
  const key = `${iso(range.from)}|${iso(range.to)}|${branchId || ""}`;
  const [state, setState] = useState({ key: "", range: null, stats: null, previous: null, comments: [], waiting: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [missing, setMissing] = useState(false);
  const request = useRef(0);
  const shownKey = useRef(""); // which range and branch the numbers on screen are for
  const target = useRef({ range, branchId, key });
  target.current = { range, branchId, key };

  const load = useCallback(async () => {
    const { range: r, branchId: b, key: k } = target.current;
    const id = ++request.current;
    const background = shownKey.current === k; // a refresh of what is on screen
    if (!background) setLoading(true);
    const before = previousRange(r);
    const [now, prev, comments, waiting] = await Promise.all([
      getStats(iso(r.from), iso(r.to), b),
      before ? getStats(iso(before.from), iso(before.to), b) : Promise.resolve({ data: null }),
      getLatest("comments", iso(r.from), iso(r.to), b, LATEST),
      getLatest("waiting", iso(r.from), iso(r.to), b, WAITING),
    ]);
    if (id !== request.current) return; // a newer request replaced this one
    setLoading(false);
    if (now.error) {
      if (now.error.missing) setMissing(true);
      else {
        console.error("BLEND: couldn't load the dashboard's numbers", now.error);
        if (!background) setError(now.error.message); // a failed refresh keeps the numbers on screen
      }
      return;
    }
    shownKey.current = k;
    setError("");
    setState({
      key: k,
      range: r,
      stats: now.data,
      previous: prev.error ? null : prev.data,
      comments: comments.data || [],
      waiting: waiting.data || [],
    });
  }, []);

  useEffect(() => {
    if (!missing) load();
  }, [key, missing, load]);

  // live: new reviews in the range count again (after a burst settles), plus a check every minute
  useEffect(() => {
    if (missing) return undefined;
    let timer = null;
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(load, SETTLE_MS);
    };
    const stop = onNewReview((review) => {
      const { range: r, branchId: b } = target.current;
      const at = new Date(review.created_at);
      if ((!r.from || at >= r.from) && (!r.to || at < r.to) && (!b || review.branch_id === b)) soon();
    });
    const poll = setInterval(() => !document.hidden && load(), POLL_MS);
    const onShow = () => !document.hidden && load();
    document.addEventListener("visibilitychange", onShow);
    return () => {
      stop();
      clearTimeout(timer);
      clearInterval(poll);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [missing, load]);

  // A low rating ticked as contacted (or un-ticked): off the list and the count at once. Call reload() once
  // it is saved (sooner would count it again before the change is in the database).
  const adjust = useCallback((id, contacted) => {
    request.current += 1; // a load already on its way counted before the change
    setState((s) => {
      if (!s.stats) return s;
      const all = { ...s.stats.all, pending: Math.max(0, s.stats.all.pending + (contacted ? -1 : 1)) };
      return { ...s, stats: { ...s.stats, all }, waiting: contacted ? s.waiting.filter((r) => r.id !== id) : s.waiting };
    });
  }, []);

  return {
    stats: state.stats,
    previous: state.previous,
    comments: state.comments,
    waiting: state.waiting,
    shownRange: state.range || range, // the range the numbers on screen are for (the last one, while a new one loads)
    upToDate: state.key === key, // the numbers are for the range and branch asked for
    firstLoad: state.stats === null && !missing,
    refreshing: loading && state.stats !== null,
    error,
    missing,
    reload: load,
    adjust,
  };
}
