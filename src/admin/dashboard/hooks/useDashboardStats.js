import { useCallback } from "react";
import { getLatest, getStats } from "../../../core/reviews";
import { previousRange } from "../lib/stats";
import { patch, useQuery } from "../lib/queryCache";

const LATEST = 6; // newest comments on Overview
const WAITING = 4; // newest customers to call on Overview

const iso = (date) => (date ? date.toISOString() : null);

// THE DASHBOARD'S TOTALS for a time range ({ from, to }) and branch (null = every branch the account may see):
// the numbers from the database (supabase/dashboard.sql), the same for the period before (for the changes),
// the newest comments and the newest customers still to call. Small answers, so it is quick however many
// reviews there are. Kept per range and branch (lib/queryCache.js): going back to one shows it at once, and new
// reviews refresh it quietly (Realtime, and a check every minute). Only a range or branch not loaded yet dims the
// page, and only a failed first load shows an error. missing: supabase/dashboard.sql hasn't been run yet.
// wanted: false for a login without a page that shows them (nothing is asked then).
export default function useDashboardStats(range, branchId = null, wanted = true) {
  const key = wanted && `stats|${iso(range.from)}|${iso(range.to)}|${branchId || ""}`;
  const fetcher = useCallback(
    async (signal) => {
      const before = previousRange(range);
      const [now, prev, comments, waiting] = await Promise.all([
        getStats(iso(range.from), iso(range.to), branchId, signal),
        before ? getStats(iso(before.from), iso(before.to), branchId, signal) : Promise.resolve({ data: null }),
        getLatest("comments", iso(range.from), iso(range.to), branchId, LATEST),
        getLatest("waiting", iso(range.from), iso(range.to), branchId, WAITING),
      ]);
      if (now.error) {
        if (!now.error.missing && !now.error.aborted) console.error("BLEND: couldn't load the dashboard's numbers", now.error);
        return { data: null, error: now.error };
      }
      return {
        data: { key, range, stats: now.data, previous: prev.error ? null : prev.data, comments: comments.data || [], waiting: waiting.data || [] },
        error: null,
      };
    },
    [key] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const query = useQuery(key, fetcher);
  const shown = query.data;
  const missing = Boolean(query.error?.missing);

  // A low rating ticked as contacted (or un-ticked): off the list and the count at once. Call reload() once
  // it is saved.
  const adjust = useCallback(
    (id, contacted) =>
      patch((k, data) => {
        if (!k.startsWith("stats|") || !data?.stats) return data;
        const all = { ...data.stats.all, pending: Math.max(0, data.stats.all.pending + (contacted ? -1 : 1)) };
        return { ...data, stats: { ...data.stats, all }, waiting: contacted ? data.waiting.filter((r) => r.id !== id) : data.waiting };
      }),
    []
  );

  return {
    stats: shown?.stats || null,
    previous: shown?.previous || null,
    comments: shown?.comments || [],
    waiting: shown?.waiting || [],
    shownRange: shown?.range || range, // the range the numbers on screen are for (the last one, while a new one loads)
    upToDate: Boolean(shown) && !query.previous, // the numbers are for the range and branch asked for
    firstLoad: !shown && !missing,
    refreshing: query.previous,
    error: query.error && !missing && (!shown || query.previous) ? query.error.message : "",
    missing,
    reload: query.reload,
    adjust,
  };
}
