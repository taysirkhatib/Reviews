// SITE SETTINGS: the only file that reads and changes the site_settings table (supabase/schema.sql).
// It holds these settings, one row each:
//   "questions"      how the questions read (Settings > Questions)
//   "effect"         the falling effect on the rating page (Settings > Effects)
//   "reviews_page"   the reviews page at /#/reviews (Settings > Reviews page; src/core/pages.js)
//   "feedback_page"  the suggestions & complaints page at /#/feedback (Settings > Feedback page)
//   "retention"      how long reviews are kept (Settings > Data; only Settings reads it)
//
// Reading uses a plain request (no Supabase library), so the rating page stays small; anyone may read.
// Saving is for admins (supabase/roles.sql) and loads the library only then.
import { SUPABASE_URL, isConfigured } from "./env";
import { restHeaders } from "./rest";

const KEYS = ["questions", "effect", "reviews_page", "feedback_page"];

// The saved settings: { data: { questions, effect, reviews_page, feedback_page } (each null if nothing is saved), error }. Gives up after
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

// One of the extra pages' settings ("reviews_page" or "feedback_page"): { data: {...} | null, error }.
export async function fetchPageSettings(key, timeout) {
  const { data, error } = await fetchSiteSettings(timeout, [key]);
  return { data: data[key], error };
}

// How long reviews are kept: { data: { months } | null (nothing saved = 1 year), error }.
export async function fetchRetentionSettings(timeout) {
  const { data, error } = await fetchSiteSettings(timeout, ["retention"]);
  return { data: data.retention, error };
}

async function save(key, value) {
  const { supabase } = await import("./supabase");
  const { error } = await supabase.from("site_settings").upsert({ key, value, updated_at: new Date().toISOString() });
  return { error };
}

// Saves the question wording (admins only). `list`: [{ key, label, short, icon, required }], [] = the file's.
export const saveQuestionSettings = (list) => save("questions", list);

// Saves the falling effect (admins only). `value`: { theme, strength }; theme "off" = none.
export const saveEffectSettings = (value) => save("effect", value);

// Saves one of the extra pages' settings (admins only): key "reviews_page" or "feedback_page".
export const savePageSettings = (key, value) => save(key, value);

// Saves how long reviews are kept (admins only). `months`: 6, 12, 24, 36 or 0 (forever).
export const saveRetentionSettings = (months) => save("retention", { months });
