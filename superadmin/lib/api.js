// THE ONLY FILE THAT TALKS TO THE SERVER: the database's functions (superadmin_… in supabase/migrations/005-007), the
// server functions (supabase/functions/) and the shops' logos in Storage. Everything answers { data, error }, where
// error is the line to show; nothing throws.
import { SUPABASE_URL } from "../../src/core/env";
import { supabase } from "../../src/core/supabase";
import { ERRORS, lineFor } from "./errors";

const LIMIT = 30000; // ms

// tells the site that the database doesn't take this sign-in any more (too long without use, or signed out elsewhere)
let signedOut = () => {};
export const onSignedOut = (work) => (signedOut = work);

// call("superadmin_shop", { shop: id }): a function of the database
export async function call(name, args = {}, limit = LIMIT) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), limit);
  try {
    const { data, error } = await supabase.rpc(name, args).abortSignal(stop.signal);
    if (!error) return { data, error: null };
    if (error.message === "signed_out") signedOut();
    return { data: null, error: lineFor(error, stop.signal.aborted) };
  } catch (error) {
    return { data: null, error: lineFor(error, stop.signal.aborted) };
  } finally {
    clearTimeout(timer);
  }
}

// ask("admin-accounts", { action: "create", … }): a server function. Ours answer { error: "…" } when they refuse; anything
// else came from Supabase in front of them (not deployed yet, or its JWT check still on)
export async function ask(name, body) {
  try {
    const { data, error } = await supabase.functions.invoke(name, { body });
    if (!error) return { data, error: null };
    if (error.name === "FunctionsFetchError") return { data: null, error: navigator.onLine ? ERRORS.server : ERRORS.offline };
    const answer = await error.context?.json?.().catch(() => null);
    if (answer?.error === "signed_out") signedOut();
    return { data: null, error: typeof answer?.error === "string" ? answer.error : ERRORS.server };
  } catch {
    return { data: null, error: ERRORS.unknown };
  }
}

// "Mark as contacted" under a Telegram alert is answered by the telegram-webhook function: opening it connects the bot to it,
// or again when that broke. "" or what is wrong
export async function connectBot() {
  try {
    const answer = await fetch(`${SUPABASE_URL}/functions/v1/telegram-webhook`, { cache: "no-store", signal: AbortSignal.timeout(LIMIT) });
    if (answer.ok) return "";
    const why = await answer.text(); // ("❌ …" is the function's own line; anything else came from Supabase in front of it)
    return why.startsWith("❌ ") ? why.slice(2) : ERRORS.button;
  } catch {
    return navigator.onLine ? ERRORS.button : ERRORS.offline;
  }
}

// ── files ──
const LOGOS = "logos"; // the bucket (005_superadmin_shops.sql): anyone may see a logo, only full control changes them
// puts a shop's logo in Storage. { data: its address, error }
export async function keepLogo(shop, blob) {
  const path = `${shop}/${crypto.randomUUID()}.${blob.type.split("/")[1]}`;
  const { error } = await supabase.storage.from(LOGOS).upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
  if (error) return { data: null, error: /fetch/i.test(error.message) ? ERRORS.offline : ERRORS.picture };
  return { data: supabase.storage.from(LOGOS).getPublicUrl(path).data.publicUrl, error: null };
}
export async function removeLogos(names) {
  const { error } = await supabase.storage.from(LOGOS).remove(names);
  return { error: error ? ERRORS.unknown : null };
}
