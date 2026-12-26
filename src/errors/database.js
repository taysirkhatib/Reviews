import { SETTINGS } from "./messages";

// WHAT KIND OF ERROR the database sent back, so each page can show the right line from messages.js.

// A table or function that isn't there yet: one of the files in supabase/ still has to be run.
export const isMissingSetup = (error) =>
  ["42P01", "42883", "PGRST202", "PGRST205"].includes(error?.code) ||
  /does not exist|could not find the (table|function)/i.test(error?.message || "");

// The account may not do this (row-level security, supabase/migrations/001_shops.sql).
export const isNotAllowed = (error) => error?.code === "42501" || /row-level security/i.test(error?.message || "");

// The reasons the database refuses a rating or a message on purpose (supabase/schema.sql raises these words).
export const LIMIT_CODES = ["rate_limit_device", "rate_limit_shop", "branch_closed", "unknown_branch", "shop_paused"];

// The refusal named in a database answer, if it is one of `allowed`, else null.
export const limitOf = (text = "", allowed = LIMIT_CODES) => allowed.find((code) => text.includes(code)) || null;

// The line under a Settings SAVE button. what: "the questions", "the effects"… (who may change it).
export function saveErrorText(error, what = "this") {
  if (isMissingSetup(error)) return SETTINGS.notReady;
  if (isNotAllowed(error)) return SETTINGS.notAllowed(what);
  return error?.message || SETTINGS.saveFailed;
}
