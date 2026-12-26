import { useEffect, useMemo, useState } from "react";
import { LOW_RATING_MAX } from "../../../../config/settings";
import { getFloor, getTables } from "../../../../core/floors";
import { averageScore } from "../../../../core/format";
import { QUESTIONS } from "../../../../core/questions";
import { onNewReview } from "../../../../core/reviews";
import { readFloor } from "../../../../floor/floor";
import { patch, peek, useQuery } from "../../lib/queryCache";

const HOUR = 3600000;
const TICK = 5000; // how often the glows fade a little

// The saved floor of a branch: { floor (null = none yet), at }. The same floor keeps its place in memory, so it isn't drawn
// again every minute.
export function useFloor(branchId) {
  const key = `floor|${branchId}`;
  return useQuery(key, async (signal) => {
    const { data, error } = await getFloor(branchId, signal);
    if (error) return { data: null, error };
    const was = peek(key);
    return { data: was && was.at === data.at ? was : { floor: readFloor(data.floor), at: data.at }, error: null };
  });
}
export const keepFloor = (branchId, floor, at) => patch((key, data) => (key === `floor|${branchId}` ? { floor, at } : data));

// The ratings from a branch's tables, live: { ratings (newest first), week, now, query }. A new one shows the moment it is
// saved; `now` is the database's clock, a few seconds apart. day: today ("2026-12-26"), so it starts again at midnight.
export default function useLiveTables(branchId, day) {
  const key = `tables|${branchId}|${day}`;
  const query = useQuery(key, async (signal) => {
    const now = Date.now();
    const from = Math.min(new Date(`${day}T00:00:00`), now - 6 * HOUR); // just after midnight the evening's tables stay lit
    const { data, error } = await getTables(branchId, new Date(from).toISOString(), new Date(now - 168 * HOUR).toISOString(), signal);
    return error ? { data: null, error } : { data: { ahead: Date.parse(data.now) - Date.now(), rows: data.rows, week: data.week }, error: null };
  });

  useEffect(
    () =>
      onNewReview((row) => {
        if (row.branch_id !== branchId || !row.table_code) return;
        patch((k, data) => (k === key && !data.rows.some((r) => r.id === row.id) ? { ...data, rows: [row, ...data.rows] } : data));
      }),
    [key, branchId]
  );

  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), TICK);
    return () => clearInterval(timer);
  }, []);

  const data = query.previous ? null : query.data; // never the tables of the branch before
  const ratings = useMemo(
    () =>
      (data?.rows || []).map((r) => ({
        id: r.id,
        code: r.table_code,
        at: Date.parse(r.created_at),
        score: averageScore([r]),
        comment: r.comment,
        low: QUESTIONS.filter((q) => r[q.key] && r[q.key] <= LOW_RATING_MAX).map((q) => q.short || q.label),
      })),
    [data]
  );
  // (a rating that came since the last tick is never in the future)
  return { query, ready: Boolean(data), ratings, week: data?.week || [], now: Math.max(clock + (data?.ahead || 0), ratings[0]?.at || 0) };
}
