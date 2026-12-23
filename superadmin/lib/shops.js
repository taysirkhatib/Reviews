// THE SUPER ADMIN'S DATABASE CALLS (supabase/migrations/004_superadmin.sql) and small helpers for showing shops.
// Branches, logins and settings use the shop site's own functions (src/core), pointed at one shop by workIn().
import { supabase } from "../../src/core/supabase";
import { SHOP } from "../../src/core/shop";

const ROOT_DOMAIN = import.meta.env.VITE_ROOT_DOMAIN || "rately.com";
export const shopHost = (slug) => `${slug}.${ROOT_DOMAIN}`;
export const shopUrl = (slug, hash = "") => `https://${shopHost(slug)}/${hash}`;

// Every request from now on names this shop (the x-rately-shop header, src/core/supabase.js): the database lets
// the super admin into one shop at a time.
export function workIn(shop) {
  Object.assign(SHOP, { id: shop.id, slug: shop.slug, name: shop.name, status: shop.status, countryCode: shop.country_code });
}

// Every shop with its numbers (superadmin_shops in 004).
export const listShops = () => supabase.rpc("superadmin_shops");

// A new shop, "setup" until it goes live. Its id is made here, so the request can name it already.
export async function createShop(fields) {
  const shop = { id: crypto.randomUUID(), status: "setup", ...fields };
  workIn(shop);
  const { error } = await supabase.from("shops").insert(shop);
  return { shop, error };
}

export const updateShop = (id, changes) => supabase.from("shops").update(changes).eq("id", id);

export const listPayments = (shopId) =>
  supabase.from("shop_payments").select("*").eq("shop_id", shopId).order("paid_on", { ascending: false });

export const recordPayment = ({ shopId, day, method, until, amount, note }) =>
  supabase.rpc("superadmin_record_payment", {
    pay_shop: shopId,
    pay_day: day,
    pay_method: method,
    pay_until: until,
    pay_amount: amount,
    pay_note: note,
  });

// Telegram alerts of the shop worked in (admin_telegram in 003): { turn_on, stars, new_code } change them; the
// answer is how they stand.
export const telegram = (changes = {}) => supabase.rpc("admin_telegram", changes);

// ── showing shops ──
const dayOf = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export const today = () => dayOf(new Date());

// "2026-12-23" + 1 month = "2027-01-23" (the 31st of a short month becomes its last day)
export function addMonths(day, months) {
  const [y, m, d] = day.split("-").map(Number);
  const last = new Date(y, m - 1 + months + 1, 0).getDate();
  return dayOf(new Date(y, m - 1 + months, Math.min(d, last)));
}

export const formatDay = (day) =>
  new Date(`${day}T00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const daysLate = (shop) => Math.round((Date.parse(today()) - Date.parse(shop.paid_until)) / 864e5);

// setup | active | due (active, paid until a day gone by) | suspended
export const stateOf = (shop) =>
  shop.status === "active" && shop.paid_until && shop.paid_until < today() ? "due" : shop.status;
export const STATE_NAMES = { setup: "Setting up", active: "Active", due: "Payment due", suspended: "Suspended" };

// "Olive & Thyme" → "OT", "BLEND" → "BL"
export function initials(name) {
  const words = String(name).match(/[\p{L}\p{N}]+/gu) || ["?"];
  return (words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)).toUpperCase();
}

// What's wrong with a new shop's address name, or "" if it's free (same rules as the shops table in 001).
const RESERVED = ["www", "admin", "app", "api", "mail", "demo", "staging", "rately", "status", "help"];
export function slugProblem(slug, shops) {
  if (slug.length < 2) return "At least 2 characters.";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return "Only small letters, numbers and single dashes.";
  if (RESERVED.includes(slug)) return "That name is kept for Rately.";
  if (shops.some((shop) => shop.slug === slug)) return "Another shop has this address.";
  return "";
}
