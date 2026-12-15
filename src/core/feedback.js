// SUGGESTIONS & COMPLAINTS: the only file that reads and changes the feedback table (supabase/schema.sql).
// The database only returns the messages of the branches the signed-in account may see (supabase/roles.sql).
import { supabase } from "./supabase";

export const FEEDBACK_LIMIT = 2000; // most messages the dashboard loads for one period

// Messages in the range (ISO timestamps or null), newest first. branchId: one branch, or null for all.
export async function getFeedback(from, to, branchId = null) {
  let query = supabase.from("feedback").select("*").order("created_at", { ascending: false }).limit(FEEDBACK_LIMIT);
  if (from) query = query.gte("created_at", from);
  if (to) query = query.lt("created_at", to);
  if (branchId) query = query.eq("branch_id", branchId);
  return query;
}

// Ticks a message handled (or not). Returns { data: [{ id }] | [], error }.
export const markHandled = (id, handled) => supabase.from("feedback").update({ handled }).eq("id", id).select("id");
