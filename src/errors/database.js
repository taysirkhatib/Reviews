import { SETTINGS } from "./messages";

// WHAT KIND OF ERROR the database sent back, so each page can show the right line from messages.js.

// A table or function that isn't there yet: schema.sql / roles.sql still has to be run once.
export const isMissingSetup = (error) =>
  ["42P01", "42883", "PGRST202", "PGRST205"].includes(error?.code) ||
  /does not exist|could not find the (table|function)/i.test(error?.message || "");

// The account may not do this (row-level security, supabase/roles.sql).
export const isNotAllowed = (error) => error?.code === "42501" || /row-level security/i.test(error?.message || "");

// The reasons the database refuses a rating or a message on purpose (supabase/schema.sql raises these words).
export const LIMIT_CODES = ["rate_limit_device", "rate_limit_shop", "branch_closed", "unknown_branch", "feedback_off"];

// The refusal named in a database answer, if it is one of `allowed`, else null.
export const limitOf = (text = "", allowed = LIMIT_CODES) => allowed.find((code) => text.includes(code)) || null;

// The line under a Settings SAVE button. what: "the questions", "the effects"… (who may change it).
export function saveErrorText(error, what = "this") {
  if (isMissingSetup(error)) return SETTINGS.needsUpdate;
  if (isNotAllowed(error)) return SETTINGS.adminsOnly(what);
  return error?.message || SETTINGS.saveFailed;
}

// The line when a branch can't be saved (the mistakes people can actually make).
export function branchErrorText(error) {
  if (error?.code === "23505") return SETTINGS.branchCodeTaken;
  if (error?.code === "23514") return SETTINGS.branchCheck;
  if (error?.code === "42501") return SETTINGS.branchAdminsOnly;
  return error?.message || SETTINGS.unknown;
}
