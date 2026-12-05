import { SUPABASE_KEY } from "../../core/env";

// Headers for a direct request to Supabase's REST API (the rating page doesn't load the Supabase library).
export function restHeaders() {
  const headers = { apikey: SUPABASE_KEY, "Content-Type": "application/json" };
  // older JWT-style anon keys also go in Authorization; new sb_publishable_ keys must not
  if (!SUPABASE_KEY.startsWith("sb_publishable_")) headers.Authorization = `Bearer ${SUPABASE_KEY}`;
  return headers;
}
