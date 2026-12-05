import { SUPABASE_URL } from "../../core/env";
import { restHeaders } from "../../core/rest";

// Database refusals from supabase/schema.sql: the spam limits, and a branch that closed or doesn't exist.
const LIMITS = ["rate_limit_device", "rate_limit_shop", "branch_closed", "unknown_branch"];

// Saves one customer review with a single small request to Supabase's REST API: the same request the
// Supabase library sends for `insert`, so customers don't have to download the whole library.
// The "customers can submit" rule and the spam limits in supabase/schema.sql decide what is allowed.
// Returns { error, limit }: limit is one of LIMITS when the database refused it for that reason.
export async function submitReview(review) {
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/reviews`, {
      method: "POST",
      headers: restHeaders(),
      body: JSON.stringify(review),
    });
    if (response.ok) return { error: null, limit: null };
    const text = await response.text();
    return {
      error: new Error(`Supabase ${response.status}: ${text}`),
      limit: LIMITS.find((code) => text.includes(code)) || null,
    };
  } catch (err) {
    return { error: err, limit: null };
  }
}
