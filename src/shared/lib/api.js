// DATA LAYER: the only file that talks to Supabase.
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

export const countReviews = (from, to) =>
  applyRange(supabase.from("reviews").select("id", { count: "exact", head: true }), from, to);

export const deleteReviews = (from, to) =>
  applyRange(supabase.from("reviews").delete({ count: "exact" }), from, to);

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

export const getSession =async () => (await supabase.auth.getSession()).data.session;
export const signIn = (email, password) => supabase.auth.signInWithPassword({ email, password });
export const signOut = () => supabase.auth.signOut();

// Calls back whenever the owner signs in or out. Returns an unsubscribe function.
export function onAuthChange(callback) {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}
