import { SUPABASE_KEY, SUPABASE_URL } from "../../../shared/lib/env";

// Database refusals from the spam protection in supabase/schema.sql.
const LIMITS = ["rate_limit_device", "rate_limit_shop"];

// Saves one customer review with a single small request to Supabase's REST API: the same request the
// Supabase library sends for `insert`, so customers don't have to download the whole library.
// The "customers can submit" rule and the spam limits in supabase/schema.sql decide what is allowed.
// Returns { error, limit }: limit is "rate_limit_device" / "rate_limit_shop" when the database refused it.
export async function submitReview(review) {
  const headers = { apikey: SUPABASE_KEY, "Content-Type": "application/json" };
  // older JWT-style anon keys also go in Authorization; new sb_publishable_ keys must not
  if (!SUPABASE_KEY.startsWith("sb_publishable_")) headers.Authorization = `Bearer ${SUPABASE_KEY}`;
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/reviews`, {
      method: "POST",
      headers,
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
