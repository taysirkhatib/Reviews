// What kind of sign-in failure Supabase reported: "offline", "busy" (too many tries, Supabase's own limit),
// "no-role" (signed in, but the account has no role), "paused" (its shop is paused) or "wrong" (anything else).
export function loginFailure(error) {
  if (error.name === "AuthRetryableFetchError" || error.status === 0) return "offline";
  if (error.status === 429 || error.code === "over_request_rate_limit") return "busy";
  if (/has no access/i.test(error.message || "")) return "no-role";
  if (/is paused/i.test(error.message || "")) return "paused";
  return "wrong";
}
