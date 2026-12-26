// BRANCHES: the only file that reads the branches table (see supabase/schema.sql). They are added and changed in super
// admin. An owner sees every branch of the shop, a branch's manager their own.
import { supabase } from "./supabase";

// The default branch first, then by opening date. Returns { data, error }.
export const listBranches = () =>
  supabase.from("branches").select("id, code, name, active, is_default, created_at").order("is_default", { ascending: false }).order("created_at");
