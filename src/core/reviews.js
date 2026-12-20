// REVIEWS: the only file that reads and changes the reviews table (sign-in lives in auth.js).
import { supabase } from "./supabase";
import { QUESTIONS } from "../config/questions";
import { QUESTIONS as SHOWN_QUESTIONS } from "./questions";
import { LOW_RATING_MAX } from "../config/settings";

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
const AT_ONCE = 10; // pages asked for at the same time (20 for the 20,000 cap would crowd the browser)

// THE COLUMNS THE DASHBOARD LOADS. Only these arrive, so 10,000 reviews download faster (device_id, used only
// against spam, stays behind). A NEW COLUMN THAT A SCREEN SHOWS MUST BE ADDED HERE, or it arrives empty.
// The question columns come from src/config/questions.js by themselves. The backup CSV (getAllReviews)
// still loads every column.
const DASHBOARD_COLUMNS = (withAnswers = true) =>
  [
    "id",
    "created_at",
    "branch_id",
    "overall",
    ...QUESTIONS.map((question) => question.key),
    "comment",
    "reasons",
    "order_details",
    "order_type",
    ...(withAnswers ? ["answers"] : []),
    "contact_name",
    "contact_phone",
    "contacted",
  ].join(",");

// "answers" (the boxes added in Settings > Questions) came later: on a database where supabase/schema.sql
// hasn't been run again since, the reviews load without it instead of not at all.
let hasAnswers = true;
const noAnswersColumn = (error) => /answers/.test(error?.message || "") && /column/i.test(error?.message || "");

// One page of reviews in the range, newest first: rows start … end-1 (and the total, when asked).
// narrow: an extra filter on the query (getContacts), or null.
const fetchPage = (columns, from, to, branchId, start, end, withCount, narrow = null) => {
  const query = applyRange(
    supabase
      .from("reviews")
      .select(columns, withCount ? { count: "exact" } : undefined)
      .order("created_at", { ascending: false })
      .order("id")
      .range(start, end - 1),
    from,
    to,
    branchId
  );
  return narrow ? narrow(query) : query;
};

// Reviews in the range, newest first, at most `cap`. The first page also asks for the total; then the other
// pages are asked for together (AT_ONCE at a time) instead of one after another, which is the slow part.
// Each page asks for its own rows by position, so a lower "Max rows" setting (a short page) is caught: that
// page's missing rows are asked for again. If the total doesn't come back, it goes page after page until
// a page comes back empty.
// Returns { data, error, truncated }: truncated = the range holds more than `cap` reviews.
async function fetchPages(columns, from, to, branchId, cap, narrow = null) {
  const byId = new Map(); // a review saved between two pages shifts the rest by one: keep each once
  const keep = (rows) => rows.forEach((row) => byId.set(row.id, row));

  const first = await fetchPage(columns, from, to, branchId, 0, Math.min(PAGE, cap), true, narrow);
  if (first.error) return { data: null, error: first.error, truncated: false };
  keep(first.data);
  const total = first.count ?? null;

  if (total == null) {
    // no total: one page after another, as before
    let start = first.data.length;
    let ended = !first.data.length;
    while (!ended && start < cap) {
      const { data, error } = await fetchPage(columns, from, to, branchId, start, Math.min(start + PAGE, cap), false, narrow);
      if (error) return { data: null, error, truncated: false };
      keep(data);
      if (!data.length) ended = true;
      start += data.length;
    }
    return { data: [...byId.values()], error: null, truncated: !ended && start >= cap };
  }

  // the total is known: the remaining positions, split into pages the size the first page actually was
  const want = Math.min(total, cap);
  const size = first.data.length || PAGE;
  const ranges = [];
  for (let start = first.data.length; start < want; start += size) ranges.push([start, Math.min(start + size, want)]);
  while (ranges.length) {
    const batch = ranges.splice(0, AT_ONCE);
    const results = await Promise.all(batch.map(([start, end]) => fetchPage(columns, from, to, branchId, start, end, false, narrow)));
    for (let i = 0; i < results.length; i++) {
      const { data, error } = results[i];
      if (error) return { data: null, error, truncated: false };
      keep(data);
      const [start, end] = batch[i];
      // a page shorter than asked ("Max rows" is lower, or reviews were deleted meanwhile): ask for the rest
      if (data.length && start + data.length < end) ranges.push([start + data.length, end]);
    }
  }
  // a review saved while loading pushes the older ones one place down, so the last may not have arrived:
  // keep reading past the end until every review counted at the start is here
  for (let start = want; byId.size < want && start < cap; ) {
    const { data, error } = await fetchPage(columns, from, to, branchId, start, Math.min(start + PAGE, cap), false, narrow);
    if (error) return { data: null, error, truncated: false };
    if (!data.length) break;
    keep(data);
    start += data.length;
  }
  return { data: [...byId.values()], error: null, truncated: total > cap };
}

// The dashboard and calendar: every review in the range, up to REVIEWS_LIMIT, only the columns screens show.
export async function getReviews(from, to, branchId = null) {
  const result = await fetchPages(DASHBOARD_COLUMNS(hasAnswers), from, to, branchId, REVIEWS_LIMIT);
  if (!hasAnswers || !noAnswersColumn(result.error)) return result;
  hasAnswers = false;
  return fetchPages(DASHBOARD_COLUMNS(false), from, to, branchId, REVIEWS_LIMIT);
}

// Every review in the range, however many, every column. Used for the backup CSV before Clear Data.
export const getAllReviews = (from, to, branchId = null) => fetchPages("*", from, to, branchId, Infinity);

// The Customers tab: every review, all time, where the customer left a phone number (only those arrive, so
// it stays quick however many reviews there are; a name alone isn't a contact), with the columns it uses.
const CONTACT_COLUMNS = () =>
  ["id", "created_at", "branch_id", "overall", ...QUESTIONS.map((question) => question.key), "order_details", "contact_name", "contact_phone"].join(",");
export const getContacts = (branchId = null) =>
  fetchPages(CONTACT_COLUMNS(), null, null, branchId, Infinity, (query) =>
    query.not("contact_phone", "is", null).neq("contact_phone", "")
  );

// THE DASHBOARD'S TOTALS for a period (counts, averages, per day, per branch), added up by the database
// (supabase/dashboard.sql), in the browser's time zone. { data, error }; data's shape: lib/summary.js.
// On a database where that file hasn't been run yet (no such function, or not allowed to run it), error.missing
// is true: the dashboard then counts itself.
export async function getStats(from, to, branchId = null) {
  const { data, error } = await supabase.rpc("dashboard_stats", {
    from_at: from,
    to_at: to,
    branch: branchId,
    questions: SHOWN_QUESTIONS.map((question) => question.key),
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    low_max: LOW_RATING_MAX,
  });
  if (!error) return { data, error: null };
  const missing = ["PGRST202", "42883", "42501"].includes(error.code);
  return { data: null, error: Object.assign(error, { missing }) };
}

// A low rating (any question at or under LOW_RATING_MAX; with no answers, a phone number left), as a filter.
const lowFilter = () => {
  const keys = SHOWN_QUESTIONS.map((question) => question.key);
  return [...keys.map((key) => `${key}.lte.${LOW_RATING_MAX}`), `and(${[...keys.map((key) => `${key}.is.null`), "contact_phone.neq."].join(",")})`].join(",");
};

// A few reviews of the period, newest first, for Overview: "comments" (with a comment) or "waiting" (low
// ratings not contacted yet). { data, error }.
export async function getLatest(kind, from, to, branchId = null, limit = 6) {
  const run = (columns) => {
    let query = applyRange(supabase.from("reviews").select(columns), from, to, branchId)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(limit);
    query = kind === "comments" ? query.not("comment", "is", null).neq("comment", "") : query.eq("contacted", false).or(lowFilter());
    return query;
  };
  const result = await run(DASHBOARD_COLUMNS(hasAnswers));
  if (!hasAnswers || !noAnswersColumn(result.error)) return result;
  hasAnswers = false;
  return run(DASHBOARD_COLUMNS(false));
}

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
