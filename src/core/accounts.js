import { SETTINGS } from "../errors/messages";
// ACCOUNTS (the super admin only, in this shop): listing and labelling accounts runs in the database (supabase/roles.sql);
// creating logins, new passwords and removing accounts run in the server function
// supabase/functions/admin-accounts, because they need Supabase's secret key.
import { supabase } from "./supabase";

// This shop's accounts: [{ id, email, role: "owner" | "branch" | "", branch_id, created_at, last_sign_in_at }]
export const listAccounts = () => supabase.rpc("admin_list_accounts");

// role: "owner" | "branch" | null (no access); branchId only for "branch".
export const setAccountRole = (accountId, role, branchId = null) =>
  supabase.rpc("admin_set_account_role", { account_id: accountId, new_role: role, new_branch_id: branchId });

// Calls the server function. Returns { data, error }; error.setup = true when the function isn't set up
// (not deployed yet, or its JWT check still switched on), so Settings can explain the one-time step.
async function callAdminFunction(body) {
  const { data, error } = await supabase.functions.invoke("admin-accounts", { body });
  if (!error) return { data, error: null };

  const response = error.context;
  if (!response || typeof response.clone !== "function") {
    return { data: null, error: { message: SETTINGS.noServerFunction, setup: true } };
  }
  let payload = null;
  try {
    payload = await response.clone().json();
  } catch {
    /* not JSON */
  }
  // our function always answers { error: "…" }; anything else came from Supabase in front of it
  if (payload?.error) return { data: null, error: { message: payload.error, setup: false } };
  return {
    data: null,
    error: {
      message: response.status === 404 ? "The server function isn't deployed yet." : payload?.message || error.message,
      setup: true,
    },
  };
}

export const checkAdminFunction = () => callAdminFunction({ action: "ping" });

export const createAccount = ({ email, password, role, branchId = null }) =>
  callAdminFunction({ action: "create", email, password, role, branch_id: branchId });

export const setAccountPassword = (accountId, password) =>
  callAdminFunction({ action: "password", user_id: accountId, password });

export const deleteAccount = (accountId) => callAdminFunction({ action: "delete", user_id: accountId });
