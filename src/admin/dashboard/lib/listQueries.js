import { ORDER_TYPES } from "../../../config/orderTypes";
import { getFollowUpTotals, getReviewRows, getReviewTotals } from "../../../core/reviews";
import { load, patch } from "./queryCache";
import { toIsoDay } from "./timeFilter";

// THE LISTS' REQUESTS (Reviews, Follow-up), each with the key it is kept under (lib/queryCache.js). The tabs and
// the dashboard's warm-up ask through these, so a page warmed up in the background is the one the tab shows.

const iso = (date) => (date ? date.toISOString() : null);
const DEFAULT_TYPE = ORDER_TYPES[0].key; // reviews without an order type count as this one
const scope = (from, to, branchId) => `${iso(from)}|${iso(to)}|${branchId || ""}`;

// The totals of a period and filters: Reviews (kind "rv") or Follow-up ("fu").
export const reviewTotals = (range, branchId, filters) => ({
  key: `rv|${scope(range.from, range.to, branchId)}|${JSON.stringify(filters)}`,
  fetch: (signal) => getReviewTotals(iso(range.from), iso(range.to), branchId, filters, DEFAULT_TYPE, signal),
});
export const followUpTotals = (range, branchId, filters) => ({
  key: `fu|${scope(range.from, range.to, branchId)}|${JSON.stringify(filters)}`,
  fetch: (signal) =>
    getFollowUpTotals(iso(range.from), iso(range.to), branchId, filters, signal).then((result) =>
      result.error ? result : { ...result, data: { ...result.data, filters, from: iso(range.from), to: iso(range.to), branchId } }
    ),
});

// One day of the period ({ from, to } Dates): that day's start and end, kept inside the period.
export function dayBounds(dayKey, range) {
  const start = new Date(`${dayKey}T00:00:00`);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
  return {
    from: range.from && range.from > start ? range.from : start,
    to: range.to && range.to < end ? range.to : end,
  };
}

// Reviews of one day matching the filters, newest first: `take` after skipping `skip`.
export const dayRows = (dayKey, range, branchId, filters, skip, take) => {
  const { from, to } = dayBounds(dayKey, range);
  return {
    key: `rows|${scope(from, to, branchId)}|${JSON.stringify(filters)}|${skip}|${take}`,
    fetch: (signal) => getReviewRows(iso(from), iso(to), branchId, filters, DEFAULT_TYPE, { skip, take }, signal),
  };
};

// Several days' slices at once ([{ day, skip, take }]): one list, newest first, each slice kept on its own.
export function slicesQuery(range, branchId, filters, slices) {
  const parts = slices.map((s) => dayRows(s.day, range, branchId, filters, s.skip, s.take));
  return {
    key: parts.length ? `page|${parts.map((p) => p.key).join("+")}` : null,
    fetch: async () => {
      const results = await Promise.all(parts.map((p) => load(p.key, p.fetch)));
      const failed = results.find((r) => r.error);
      return failed ? { data: null, error: failed.error } : { data: results.flatMap((r) => r.data), error: null };
    },
  };
}

// A low rating ticked (or un-ticked) as contacted: every kept list shows it at once, and Follow-up's counts move
// (Contacted / To call, and the days of the list it leaves or joins). The database is asked again once it is saved.
export function patchContacted(review, contacted) {
  const day = toIsoDay(new Date(review.created_at));
  const at = new Date(review.created_at);
  patch((key, data) => {
    if ((key.startsWith("rows|") || key.startsWith("page|")) && Array.isArray(data)) {
      return data.some((r) => r.id === review.id) ? data.map((r) => (r.id === review.id ? { ...r, contacted } : r)) : data;
    }
    if (!key.startsWith("fu|") || !data?.filters) return data;
    const inside = (!data.from || at >= new Date(data.from)) && (!data.to || at < new Date(data.to)) && (!data.branchId || review.branch_id === data.branchId);
    if (!inside) return data;
    const { filters } = data;
    const listed = (value) => (filters.contacted === undefined || filters.contacted === value) && (!filters.phone || Boolean(review.contact_phone));
    const move = Number(listed(contacted)) - Number(listed(!contacted));
    return {
      ...data,
      done: Math.max(0, data.done + (contacted ? 1 : -1)),
      days: move ? data.days.map((d) => (d.day === day ? { ...d, n: Math.max(0, d.n + move) } : d)) : data.days,
    };
  });
}
