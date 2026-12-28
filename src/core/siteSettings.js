// SITE SETTINGS: the only file that reads and changes the site_settings table (supabase/schema.sql). Each shop
// has its own (supabase/migrations/001_shops.sql); it holds these settings, one row each:
//   "questions"      how the questions read (Settings > Questions)
//   "fields"         the boxes under them (Settings > Questions; core/fields.js)
//   "effect"         the falling effect on the rating page (Settings > Effects)
//   "reviews_page"   the reviews page at /#/reviews (Settings > Reviews page; src/core/pages.js)
// and, changed only in super admin: "look", "words", "order_types", "retention" (how long reviews are kept),
// "ai_reports" (whether AI reports are made), "customers" (whether the Customers tab has SEND MESSAGE) and "tables" (whether the
// shop has Tables, and its design; core/tables.js).
// "floor:<branch id>" is each branch's floor: core/floors.js.
//
// The rating and reviews pages get theirs with the shop (core/shop.js). Here the shop's signed-in accounts read them, and
// owners save the first four (001_shops.sql): the Supabase library loads only then.
import { isConfigured } from "./env";
import { SHOP } from "./shop";

const KEYS = ["questions", "effect", "reviews_page", "fields"];

// The saved settings: { data: { questions, effect, reviews_page, fields } (each null if nothing is saved), error }. Gives up after
// `timeout` ms. `keys`: which settings to read.
export async function fetchSiteSettings(timeout = 10000, keys = KEYS) {
  const none = Object.fromEntries(keys.map((key) => [key, null]));
  if (!isConfigured) return { data: none, error: null };
  const { supabase } = await import("./supabase");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const { data: rows, error } = await supabase
    .from("site_settings")
    .select("key, value")
    .in("key", keys)
    .abortSignal(controller.signal);
  clearTimeout(timer);
  if (error) {
    return { data: none, error: controller.signal.aborted ? { message: "The database didn't answer in time." } : error };
  }
  const data = { ...none };
  for (const row of rows) data[row.key] = row.value;
  return { data, error: null };
}

// The saved falling effect: { data: { theme, strength } | null (nothing saved), error }.
export async function fetchEffectSettings(timeout) {
  const { data, error } = await fetchSiteSettings(timeout);
  return { data: data.effect, error };
}

// The reviews page's settings ("reviews_page"): { data: {...} | null, error }.
export async function fetchPageSettings(key, timeout) {
  const { data, error } = await fetchSiteSettings(timeout, [key]);
  return { data: data[key], error };
}

// Whether AI reports are made: { data: { enabled } | null (nothing saved = on), error }.
export async function fetchAiReportsSettings(timeout) {
  const { data, error } = await fetchSiteSettings(timeout, ["ai_reports"]);
  return { data: data.ai_reports, error };
}

// Whether the Customers tab has SEND MESSAGE (nothing saved = yes): { data: { send }, error }.
export async function fetchCustomersSettings(timeout) {
  const { data, error } = await fetchSiteSettings(timeout, ["customers"]);
  return { data: error ? null : { send: data.customers?.send !== false }, error };
}

async function save(key, value) {
  const { supabase } = await import("./supabase");
  const { error } = await supabase
    .from("site_settings")
    .upsert({ shop_id: SHOP.id, key, value, updated_at: new Date().toISOString() }, { onConflict: "shop_id,key" });
  return { error };
}

// Saves the question wording. `list`: [{ key, label, short, icon, required }], [] = the file's.
export const saveQuestionSettings = (list) => save("questions", list);

// Saves the boxes under the questions (toSavedFields in core/fields.js); [] = as the shop started.
export const saveFieldSettings = (value) => save("fields", value);

// Saves the falling effect. `value`: { theme, strength }; theme "off" = none.
export const saveEffectSettings = (value) => save("effect", value);

// Saves the reviews page's settings: key "reviews_page".
export const savePageSettings = (key, value) => save(key, value);
