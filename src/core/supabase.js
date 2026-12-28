import { createClient } from "@supabase/supabase-js";
import { signInStorage } from "./keepSignedIn";
import { SUPABASE_KEY, SUPABASE_URL, isConfigured } from "./env";

export { isConfigured };
export const supabase = isConfigured ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storage: signInStorage || undefined } }) : null;
// a second sign-in beside this one, kept nowhere (auth.js)
let second;
export const secondClient = () => (second ??= createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: "rately-second" } }));
