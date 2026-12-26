// THE SHOP this site is opened for. Every shop has its own address, <slug>.rately.com (VITE_ROOT_DOMAIN in .env);
// anywhere else (your computer, a preview link) VITE_SHOP in .env names it.
//   slug                                   from the address, at once
//   id, name, status, countryCode          from the database, once loadShop() has run
//   status  "setup" (being prepared: no ratings yet) | "active" | "suspended" (paused) | null (no shop has this
//           address) | undefined (not looked up: no .env, or the lookup failed)
// Plain requests only (no Supabase library), so the rating page stays small.
import { SUPABASE_URL, isConfigured } from "./env";
import { restHeaders } from "./rest";

const ROOT = String(import.meta.env.VITE_ROOT_DOMAIN || "").toLowerCase();
const HOST = window.location.hostname.toLowerCase();

export const SHOP = {
  slug: ROOT && HOST.endsWith(`.${ROOT}`) ? HOST.slice(0, -ROOT.length - 1) : String(import.meta.env.VITE_SHOP || "").toLowerCase(),
  id: null,
  name: "",
  status: undefined,
  countryCode: "961",
};

// Looks the shop up (supabase/migrations/001_shops.sql, shop_for_site) with the settings its pages need. Resolves to
// { settings: { questions, fields, effect, reviews_page, look, words, order_types } (only what is saved), error }. Gives up
// after `timeout` ms, so a slow network never keeps the rating page from showing (the shop's folder is used;
// ensureShop() tries again).
export async function loadShop(timeout = 3000) {
  if (!isConfigured) return { settings: {}, error: null };
  if (!SHOP.slug) {
    SHOP.status = null;
    return { settings: {}, error: null };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/shop_for_site`, {
      method: "POST",
      headers: restHeaders(),
      body: JSON.stringify({ shop_slug: SHOP.slug }),
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response.ok) return { settings: {}, error: new Error(`Supabase ${response.status}`) };
    const [row] = await response.json();
    if (!row) {
      SHOP.status = null;
      return { settings: {}, error: null };
    }
    Object.assign(SHOP, { id: row.id, name: row.name, status: row.status, countryCode: row.country_code });
    return { settings: row.settings || {}, error: null };
  } catch (error) {
    return { settings: {}, error };
  } finally {
    clearTimeout(timer);
  }
}

// The shop's id, looked up again if the first try failed (a rating can't be filed without it); null if it can't be.
export async function ensureShop() {
  if (!SHOP.id && SHOP.status !== null) await loadShop(15000);
  return SHOP.id;
}
