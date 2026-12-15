import { SUPABASE_URL } from "../../core/env";
import { restHeaders } from "../../core/rest";

// Database refusals from supabase/schema.sql (check_feedback_limits).
const LIMITS = ["rate_limit_device", "rate_limit_shop", "branch_closed", "unknown_branch", "feedback_off"];

// Saves one suggestion or complaint with a single small request (like submitReview.js, no Supabase library).
// message: { id, kind: "suggestion" | "complaint", message, level, branch_id?, device_id }. The id is made
// once and sent again on a retry, so a lost "saved" answer can't make a second copy.
// Returns { error, limit }: limit is one of LIMITS when the database refused it for that reason.
export async function submitFeedback(message) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/feedback`, {
      method: "POST",
      headers: restHeaders(),
      body: JSON.stringify(message),
      signal: controller.signal,
    });
    if (response.ok) return { error: null, limit: null };
    const text = await response.text();
    if (response.status === 409 && text.includes("23505")) return { error: null, limit: null }; // already saved
    return { error: new Error(`Supabase ${response.status}: ${text}`), limit: LIMITS.find((code) => text.includes(code)) || null };
  } catch (error) {
    return { error, limit: null };
  } finally {
    clearTimeout(timer);
  }
}
