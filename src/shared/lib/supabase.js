import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL, isConfigured } from "./env";

export { isConfigured };
export const supabase = isConfigured ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;
