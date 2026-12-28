import { SUPABASE_URL } from "../../core/env";
import { restHeaders } from "../../core/rest";
import { pickOf } from "../../core/orderTypes";
import { LIMIT_CODES, limitOf } from "../../errors/database";

// Database refusals from supabase/schema.sql: the spam limits, and a branch that closed or doesn't exist.
const LIMITS = LIMIT_CODES;

const TIMEOUT_MS = 15000; // a weak connection gets "try again" instead of a button that spins for minutes

// Saves one customer review with a single small request to Supabase's REST API: the same request the
// Supabase library sends for `insert`, so customers don't have to download the whole library.
// The "customers can submit" rule and the spam limits in supabase/schema.sql decide what is allowed.
// review.id: made once per rating and sent again on every retry. If the first try was saved but its answer
// got lost, the database refuses the copy (same id, code 23505) and that counts as sent: no duplicates.
// Returns { error, limit }: limit is one of LIMITS when the database refused it for that reason.
export async function submitReview(review) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/reviews`, {
      method: "POST",
      headers: restHeaders(),
      body: JSON.stringify(review),
      signal: controller.signal,
    });
    if (response.ok) return { error: null, limit: null };
    const text = await response.text();
    if (response.status === 409 && text.includes("23505")) return { error: null, limit: null }; // already saved
    // the database doesn't know "pickup" and "delivery" yet (supabase/migrations/005_superadmin_shops.sql), or has no
    // order_type column at all: save the rating as takeaway / delivery, or without its type, rather than lose it
    if (review.order_type && text.includes("order_type")) {
      const { order_type: type, ...rest } = review;
      return submitReview(pickOf(type) ? { ...rest, order_type: "takeaway" } : rest);
    }
    // the same for the table (supabase/migrations/008_tables.sql)
    if (review.table_code && text.includes("table_code")) {
      const { table_code: _skip, ...rest } = review;
      return submitReview(rest);
    }
    // the same for "answers" (the boxes added in Settings > Questions): save the rating without them
    if (review.answers && text.includes("answers")) {
      const { answers: _skip, ...rest } = review;
      return submitReview(rest);
    }
    return {
      error: new Error(`Supabase ${response.status}: ${text}`),
      limit: limitOf(text, LIMITS),
    };
  } catch (err) {
    return { error: err, limit: null };
  } finally {
    clearTimeout(timer);
  }
}
