// REVIEWS: the only file that reads and changes the reviews table (sign-in lives in auth.js).
import { supabase } from "./supabase";

function applyRange(query, from, to) {
  if (from) query = query.gte("created_at", from);
  if (to) query = query.lt("created_at", to);
  return query;
}

export const REVIEWS_LIMIT = 2000; // most reviews one request returns

// from / to: ISO timestamps (or null for open-ended). Newest first, at most REVIEWS_LIMIT.
export const getReviews = (from, to) =>
  applyRange(
    supabase.from("reviews").select("*").order("created_at", { ascending: false }).limit(REVIEWS_LIMIT),
    from,
    to
  );

// Every review in the range, however many (fetched 1000 at a time), newest first. Used for the backup
// CSV before Clear Data. Returns { data, error }.
export async function getAllReviews(from, to) {
  const PAGE = 1000;
  const rows = [];
  for (let start = 0; ; start += PAGE) {
    const { data, error } = await applyRange(
      supabase.from("reviews").select("*").order("created_at", { ascending: false }).order("id").range(start, start + PAGE - 1),
      from,
      to
    );
    if (error) return { data: null, error };
    rows.push(...data);
    if (data.length < PAGE) return { data: rows, error: null };
  }
}

export const countReviews = (from, to) =>
  applyRange(supabase.from("reviews").select("id", { count: "exact", head: true }), from, to);

// Permanently deletes the reviews in the range. Returns { count, error }; on success it also tells every
// onReviewsDeleted listener, so screens holding reviews in memory (the calendar) can drop them.
export async function deleteReviews(from, to) {
  const result = await applyRange(supabase.from("reviews").delete({ count: "exact" }), from, to);
  if (!result.error && result.count) deletedListeners.forEach((listener) => listener());
  return result;
}

const deletedListeners = new Set();
// Calls back after reviews were deleted. Returns an unsubscribe function.
export function onReviewsDeleted(callback) {
  deletedListeners.add(callback);
  return () => deletedListeners.delete(callback);
}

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
