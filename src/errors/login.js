// What kind of sign-in failure Supabase reported: "offline", "busy" (too many tries, Supabase's own limit),
// "no-role" (signed in, but roles.sql gave the account no role) or "wrong" (anything else).
export function loginFailure(error) {
  if (error.name === "AuthRetryableFetchError" || error.status === 0) return "offline";
  if (error.status === 429 || error.code === "over_request_rate_limit") return "busy";
  if (/has no access/i.test(error.message || "")) return "no-role";
  return "wrong";
}
