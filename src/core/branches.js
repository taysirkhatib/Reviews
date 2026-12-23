// BRANCHES: the only file that reads and changes the branches table (see supabase/schema.sql).
// Signed-in accounts see the branches they may see: the super admin and owners all, a branch account its own.
import { supabase } from "./supabase";
import { SHOP } from "./shop";

const COLUMNS = "id, code, name, active, is_default, created_at";

// The default branch first, then by opening date. Returns { data, error }.
export const listBranches = () =>
  supabase.from("branches").select(COLUMNS).order("is_default", { ascending: false }).order("created_at");

export const addBranch = ({ name, code }) =>
  supabase.from("branches").insert({ shop_id: SHOP.id, name, code }).select(COLUMNS).single();

// changes: { name } and / or { active }
export const updateBranch = (id, changes) =>
  supabase.from("branches").update(changes).eq("id", id).select(COLUMNS).single();

// Deletes a branch for good, with all its reviews (the super admin; not the main branch, nor one that still has logins:
// supabase/roles.sql, admin_delete_branch). Returns { data: number of reviews deleted, error }.
export const deleteBranch = (id) => supabase.rpc("admin_delete_branch", { target: id });

// True when the database has no branches table yet (schema.sql not run again since branches were added).
