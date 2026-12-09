import { SUPABASE_URL } from "../../core/env";
import { restHeaders } from "../../core/rest";

// Database refusals from supabase/schema.sql: the spam limits, and a branch that closed or doesn't exist.
const LIMITS = ["rate_limit_device", "rate_limit_shop", "branch_closed", "unknown_branch"];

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
    return {
      error: new Error(`Supabase ${response.status}: ${text}`),
      limit: LIMITS.find((code) => text.includes(code)) || null,
    };
  } catch (err) {
    return { error: err, limit: null };
  } finally {
    clearTimeout(timer);
  }
}
