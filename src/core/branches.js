// BRANCHES: the only file that reads and changes the branches table (see supabase/schema.sql).
// Signed-in accounts see the branches they may see: owners and admins all, a branch account its own.
import { supabase } from "./supabase";

const COLUMNS = "id, code, name, active, is_default, created_at";

// The default branch first, then by opening date. Returns { data, error }.
export const listBranches = () =>
  supabase.from("branches").select(COLUMNS).order("is_default", { ascending: false }).order("created_at");

export const addBranch = ({ name, code }) => supabase.from("branches").insert({ name, code }).select(COLUMNS).single();

// changes: { name } and / or { active }
export const updateBranch = (id, changes) =>
  supabase.from("branches").update(changes).eq("id", id).select(COLUMNS).single();

// True when the database has no branches table yet (schema.sql not run again since branches were added).
export const isMissingSetup = (error) =>
  ["42P01", "42883", "PGRST202", "PGRST205"].includes(error?.code) ||
  /does not exist|could not find the (table|function)/i.test(error?.message || "");

// A friendlier message for the errors people can actually cause.
export function branchErrorMessage(error) {
  if (error?.code === "23505") return "Another branch already uses this link name. Pick a different one.";
  if (error?.code === "23514") return "Check the name (1–60 characters) and the link name (2–40 letters, numbers or dashes).";
  if (error?.code === "42501") return "Only admins can change branches.";
  return error?.message || "Something went wrong.";
}
