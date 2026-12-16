import { SUPABASE_URL, isConfigured } from "../../core/env";
import { restHeaders } from "../../core/rest";

// THE REVIEWS PAGE'S NUMBERS (supabase/schema.sql, public_reviews_summary): customers can't read the reviews
// table, so the database hands over only what the page shows, always for the whole store (every branch).
// Resolves to
//   { data: { enabled, count, average, stars: [1★…5★], loves: [counts], comments: [...] } | null, error }
// data.enabled false = switched off in Settings.
export async function fetchReviewsSummary() {
  if (!isConfigured) return { data: null, error: new Error("Supabase isn't connected yet (see .env).") };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/public_reviews_summary`, {
      method: "POST",
      headers: restHeaders(),
      body: JSON.stringify({ branch_code: null }), // null = every branch
      signal: controller.signal,
    });
    if (!response.ok) return { data: null, error: new Error(`Supabase ${response.status}`) };
    return { data: await response.json(), error: null };
  } catch (error) {
    return { data: null, error };
  } finally {
    clearTimeout(timer);
  }
}
