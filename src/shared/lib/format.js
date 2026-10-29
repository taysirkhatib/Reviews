import { COUNTRY_CODE } from "../../config/settings";

export const PHONE_PATTERN = /^\+?[\d\s\-()]{6,20}$/;

export const formatAverage = (value) => (value ? value.toFixed(1) : "–");

export const formatDate = (iso) =>
  new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

export const percent = (part, total) => (total ? Math.round((part / total) * 100) : 0);

export function average(rows, key) {
  const values = rows.map((row) => row[key]).filter(Boolean);
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

// Turns a typed phone number into digits with a country code (for tel: and wa.me links).
export function phoneDigits(phone) {
  const cleaned = phone.replace(/[^\d+]/g, "");
  if (cleaned.startsWith("+")) return cleaned.slice(1);
  if (cleaned.startsWith("00")) return cleaned.slice(2);
  return COUNTRY_CODE + cleaned.replace(/^0+/, "");
}
