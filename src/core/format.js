import { QUESTIONS } from "./questions";
import { SHOP } from "./shop";

export const PHONE_PATTERN = /^\+?[\d\s\-()]{6,20}$/;

// The rating page's phone box starts with the shop's country code ("+961 "), so customers type only their number.
export const phonePrefix = () => `+${SHOP.countryCode} `;

// A typed phone number as it is saved: single spaces (the database accepts plain spaces only); just the country
// code = no number; a 0 typed after the country code goes (+961 03… → +961 3…), so call and WhatsApp links work.
export function cleanPhone(phone) {
  const typed = phone.trim().replace(/\s+/g, " ");
  const prefix = phonePrefix();
  if (!typed.startsWith(prefix)) return typed === prefix.trim() ? "" : typed;
  return (prefix + typed.slice(prefix.length).replace(/^0+/, "")).trim();
}

// Longest comment ("Tell us more") a customer can type. The rating page shows the limit only once it's
// reached (customer/components/CharLimit.jsx). Keep it at most 1000, the database's limit (supabase/schema.sql).
export const COMMENT_MAX = 100;

export const formatAverage = (value) => (value ? value.toFixed(1) : "–");

export const formatDate = (iso) =>
  new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

export const percent = (part, total) => (total ? Math.round((part / total) * 100) : 0);

export function average(rows, key) {
  const values = rows.map((row) => row[key]).filter(Boolean);
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

// The exact average of every service answer in `rows` (the stored "overall" is rounded, so it is only
// the fallback for old reviews without service ratings). Used by every average the dashboard shows.
export function averageScore(rows) {
  const answers = rows.flatMap((row) => QUESTIONS.map((q) => row[q.key]).filter(Boolean));
  if (!answers.length) return average(rows, "overall");
  return answers.reduce((a, b) => a + b, 0) / answers.length;
}

// Turns a typed phone number into digits with a country code, the shop's when it has none (for tel: and wa.me links).
export function phoneDigits(phone) {
  const cleaned = phone.replace(/[^\d+]/g, "");
  if (cleaned.startsWith("+")) return cleaned.slice(1);
  if (cleaned.startsWith("00")) return cleaned.slice(2);
  return SHOP.countryCode + cleaned.replace(/^0+/, "");
}
