// REVIEWS: the only file that reads and changes the reviews table (sign-in lives in auth.js).
import { supabase } from "./supabase";

// from / to: ISO timestamps (or null for open-ended). branchId: one branch, or null for every branch the
// account may see (the database only ever returns those, see supabase/roles.sql).
function applyRange(query, from, to, branchId) {
  if (from) query = query.gte("created_at", from);
  if (to) query = query.lt("created_at", to);
  if (branchId) query = query.eq("branch_id", branchId);
  return query;
}

export const REVIEWS_LIMIT = 20000; // most reviews the dashboard loads for one period (a safety cap)
const PAGE = 1000; // Supabase's "Max rows" (Project Settings > API) is 1000 unless changed

// Reviews in the range, newest first, fetched page after page until all have arrived (at most `cap`).
// The first page also asks for the total, so a lower "Max rows" setting can't end it early; if the total
// doesn't come back, it keeps going until a page comes back empty.
// Returns { data, error, truncated }: truncated = the range holds more than `cap` reviews.
async function fetchPages(from, to, branchId, cap) {
  const byId = new Map(); // a review saved between two pages shifts the rest by one: keep each once
  let total; // undefined before the first page; null if Supabase didn't say
  let start = 0;
  let ended = false;
  // until every review has arrived (counted by id, so a shift that repeats one row asks for one more page)
  while (start < cap && !(total != null && byId.size >= Math.min(total, cap))) {
    const { data, error, count } = await applyRange(
      supabase
        .from("reviews")
        .select("*", total === undefined ? { count: "exact" } : undefined)
        .order("created_at", { ascending: false })
        .order("id")
        .range(start, Math.min(start + PAGE, cap) - 1),
      from,
      to,
      branchId
    );
    if (error) return { data: null, error, truncated: false };
    if (total === undefined) total = count ?? null;
    data.forEach((row) => byId.set(row.id, row));
    if (!data.length) {
      ended = true;
      break;
    }
    start += data.length;
  }
  const truncated = total != null ? total > cap : !ended && start >= cap;
  return { data: [...byId.values()], error: null, truncated };
}

// The dashboard and calendar: every review in the range, up to REVIEWS_LIMIT.
export const getReviews = (from, to, branchId = null) => fetchPages(from, to, branchId, REVIEWS_LIMIT);

// Every review in the range, however many. Used for the backup CSV before Clear Data.
export const getAllReviews = (from, to, branchId = null) => fetchPages(from, to, branchId, Infinity);

export const countReviews = (from, to, branchId = null) =>
  applyRange(supabase.from("reviews").select("id", { count: "exact", head: true }), from, to, branchId);

// Permanently deletes the reviews in the range. Returns { count, error }; on success it also tells every
// onReviewsDeleted listener, so screens holding reviews in memory (the calendar) can drop them.
export async function deleteReviews(from, to, branchId = null) {
  const result = await applyRange(supabase.from("reviews").delete({ count: "exact" }), from, to, branchId);
  if (!result.error && result.count) deletedListeners.forEach((listener) => listener());
  return result;
}

const deletedListeners = new Set();
// Calls back after reviews were deleted. Returns an unsubscribe function.
export function onReviewsDeleted(callback) {
  deletedListeners.add(callback);
  return () => deletedListeners.delete(callback);
}

// The nightly clean-up (Settings > Data, admins): { data: { scheduled, last_run, last_deleted }, error }.
export const getCleanupStatus = () => supabase.rpc("review_cleanup_status");

export const markContacted = (id, contacted) =>
  supabase.from("reviews").update({ contacted }).eq("id", id).select("id");

// Calls back with each newly submitted review, the moment it is saved (Supabase Realtime).
// Needs the realtime line at the end of supabase/schema.sql. Returns an unsubscribe function.
export function onNewReview(callback) {
  const channel = supabase
    .channel(`new-reviews-${Math.random().toString(36).slice(2)}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "reviews" }, (payload) => callback(payload.new))
    .subscribe();
  return () => supabase.removeChannel(channel);
}
