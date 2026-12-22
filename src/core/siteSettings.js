// SITE SETTINGS: the only file that reads and changes the site_settings table (supabase/schema.sql).
// It holds these settings, one row each:
//   "questions"      how the questions read (Settings > Questions)
//   "effect"         the falling effect on the rating page (Settings > Effects)
//   "reviews_page"   the reviews page at /#/reviews (Settings > Reviews page; src/core/pages.js)
//   "retention"      how long reviews are kept (Settings > Data; only Settings reads it)
//   "fields"         which of the rating page's four boxes are required (Settings > Questions; core/fields.js)
//   "ai_reports"     whether AI reports are made (Settings > AI reports; supabase/ai-reports.sql)
//
// Reading uses a plain request (no Supabase library), so the rating page stays small; anyone may read.
// Saving is for admins (supabase/roles.sql) and loads the library only then.
import { SUPABASE_URL, isConfigured } from "./env";
import { restHeaders } from "./rest";

const KEYS = ["questions", "effect", "reviews_page", "fields"];

// The saved settings: { data: { questions, effect, reviews_page, fields } (each null if nothing is saved), error }. Gives up after
// `timeout` ms, so a slow network never keeps the rating page from showing (it then uses the file's wording
// and no effect). `keys`: which settings to read.
export async function fetchSiteSettings(timeout = 3000, keys = KEYS) {
  const none = Object.fromEntries(keys.map((key) => [key, null]));
  if (!isConfigured) return { data: none, error: null };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/site_settings?key=in.(${keys.join(",")})&select=key,value`, {
      headers: restHeaders(),
      cache: "no-store",
      signal: controller.signal,
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      return { data: none, error: { code: body?.code, message: body?.message || `Error ${response.status}` } };
    }
    const data = { ...none };
    for (const row of Array.isArray(body) ? body : []) if (keys.includes(row.key)) data[row.key] = row.value;
    return { data, error: null };
  } catch (error) {
    return { data: none, error: { message: error.name === "AbortError" ? "The database didn't answer in time." : error.message } };
  } finally {
    clearTimeout(timer);
  }
}

// The saved question wording: { data: [...] | null (nothing saved), error }.
export async function fetchQuestionSettings(timeout) {
  const { data, error } = await fetchSiteSettings(timeout);
  return { data: data.questions, error };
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

// How long reviews are kept: { data: { months } | null (nothing saved = 1 year), error }.
export async function fetchRetentionSettings(timeout) {
  const { data, error } = await fetchSiteSettings(timeout, ["retention"]);
  return { data: data.retention, error };
}

// Whether AI reports are made: { data: { enabled } | null (nothing saved = on), error }.
export async function fetchAiReportsSettings(timeout) {
  const { data, error } = await fetchSiteSettings(timeout, ["ai_reports"]);
  return { data: data.ai_reports, error };
}

async function save(key, value) {
  const { supabase } = await import("./supabase");
  const { error } = await supabase.from("site_settings").upsert({ key, value, updated_at: new Date().toISOString() });
  return { error };
}

// Saves the question wording (admins and owners). `list`: [{ key, label, short, icon, required }], [] = the file's.
export const saveQuestionSettings = (list) => save("questions", list);

// Saves which of the four boxes are required (admins and owners). `value`: { order, comment, name, phone } (true/false).
export const saveFieldSettings = (value) => save("fields", value);

// Saves the falling effect (admins and owners). `value`: { theme, strength }; theme "off" = none.
export const saveEffectSettings = (value) => save("effect", value);

// Saves the reviews page's settings (admins and owners): key "reviews_page".
export const savePageSettings = (key, value) => save(key, value);

// Saves how long reviews are kept (admins only). `months`: 6, 12, 24, 36 or 0 (forever).
export const saveRetentionSettings = (months) => save("retention", { months });

// Switches the AI reports on or off (admins only).
export const saveAiReportsSettings = (enabled) => save("ai_reports", { enabled });
