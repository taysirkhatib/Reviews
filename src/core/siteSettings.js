// SITE SETTINGS: the only file that reads and changes the site_settings table (supabase/schema.sql).
// Today it holds one setting, "questions": how the questions read (Settings > Questions).
//
// Reading uses a plain request (no Supabase library), so the rating page stays small; anyone may read.
// Saving is for admins (supabase/roles.sql) and loads the library only then.
import { SUPABASE_URL, isConfigured } from "./env";
import { restHeaders } from "./rest";

// The saved question wording: { data: [...] | null (nothing saved), error }. Gives up after `timeout` ms,
// so a slow network never keeps the rating page from showing (it then uses the file's wording).
export async function fetchQuestionSettings(timeout = 3000) {
  if (!isConfigured) return { data: null, error: null };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/site_settings?key=eq.questions&select=value`, {
      headers: restHeaders(),
      cache: "no-store",
      signal: controller.signal,
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      return { data: null, error: { code: body?.code, message: body?.message || `Error ${response.status}` } };
    }
    return { data: Array.isArray(body) && body[0] ? body[0].value : null, error: null };
  } catch (error) {
    return { data: null, error: { message: error.name === "AbortError" ? "The database didn't answer in time." : error.message } };
  } finally {
    clearTimeout(timer);
  }
}

// Saves the question wording (admins only). `list`: [{ key, label, short, icon, required }], [] = the file's.
export async function saveQuestionSettings(list) {
  const { supabase } = await import("./supabase");
  const { error } = await supabase
    .from("site_settings")
    .upsert({ key: "questions", value: list, updated_at: new Date().toISOString() });
  return { error };
}
