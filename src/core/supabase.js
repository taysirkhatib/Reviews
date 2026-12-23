import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL, isConfigured } from "./env";
import { SHOP } from "./shop";

// Every request names the shop this site is opened for (x-rately-shop). The database reads it only for the super
// admin, who works in one shop at a time (app_shop() in supabase/migrations/001_shops.sql).
const withShop = (url, init = {}) =>
  fetch(url, SHOP.id ? { ...init, headers: { ...Object.fromEntries(new Headers(init.headers)), "x-rately-shop": SHOP.id } } : init);

export { isConfigured };
export const supabase = isConfigured ? createClient(SUPABASE_URL, SUPABASE_KEY, { global: { fetch: withShop } }) : null;
