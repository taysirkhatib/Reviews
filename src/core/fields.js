import { BOXES } from "@shop/fields";

// THE BOXES ON THE RATING PAGE (under the questions): the four built-in ones, "What was your order?", "Tell us
// more", the name and the phone number, plus up to CUSTOM_MAX boxes an admin adds. In Settings > Questions an
// admin can reword any of them (English and Arabic), make it required, delete a built-in one (it's hidden from
// the rating page; RESTORE brings it back) and add or delete their own.
//
// How a new company starts: tenants/<shop>/fields.js. Saved in site_settings as "fields": [{ key, label, labelAr, required, shown }, …, { key: "x…", label, labelAr,
// required, custom: true }]. main.jsx loads it before the app appears. Built-in boxes save in their own columns
// (column below); an added box's answer goes in the reviews' "answers" column: { "<key>": "the answer" }.
//
// FIELDS is one shared list that applyFieldSettings() refills in place, so read it while rendering.

export const FIELD_LABEL_MAX = 60;
export const ANSWER_MAX = 200; // one answer to an added box (same limit in supabase/schema.sql)
export const CUSTOM_MAX = 6; // boxes an admin can add

// The built-in boxes as a new company starts (tenants/<shop>/fields.js), in the order they show, each with the
// database column it saves in.
const COLUMNS = {
  order: "order_details",
  comment: "comment",
  name: "contact_name",
  phone: "contact_phone",
};
export const BUILT_IN = BOXES.filter((box) => COLUMNS[box.key]).map((box) => ({
  key: box.key,
  label: box.label,
  labelAr: box.labelAr || "",
  icon: box.icon || "chat",
  required: box.required === true,
  shown: box.shown !== false,
  column: COLUMNS[box.key],
}));
export const CUSTOM_ICON = "edit";

const text = (value, max) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";
const isCustomKey = (key) =>
  typeof key === "string" && /^x[a-z0-9]{4,20}$/.test(key);

// A new added box's key: "x" and letters / numbers (also what its answer is saved under).
export const newFieldKey = () =>
  `x${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// The full list from what was saved: every built-in box (with its saved wording, required, shown) in its place,
// then the added boxes. Anything missing or broken falls back to how tenants/<shop>/fields.js starts it.
export function mergeFields(saved) {
  const list = Array.isArray(saved)
    ? saved.filter((f) => f && typeof f === "object")
    : [];
  const byKey = new Map(list.map((f) => [f.key, f]));
  const builtIn = BUILT_IN.map((base) => {
    const entry = byKey.get(base.key) || {};
    return {
      ...base,
      label: text(entry.label, FIELD_LABEL_MAX) || base.label,
      labelAr:
        typeof entry.labelAr === "string"
          ? text(entry.labelAr, FIELD_LABEL_MAX)
          : base.labelAr,
      required:
        typeof entry.required === "boolean" ? entry.required : base.required,
      shown: typeof entry.shown === "boolean" ? entry.shown : base.shown,
      custom: false,
    };
  });
  const seen = new Set();
  const custom = list
    .filter(
      (f) =>
        f.custom && isCustomKey(f.key) && !seen.has(f.key) && seen.add(f.key),
    )
    .slice(0, CUSTOM_MAX)
    .map((f) => ({
      key: f.key,
      label: text(f.label, FIELD_LABEL_MAX),
      labelAr: text(f.labelAr, FIELD_LABEL_MAX),
      icon: CUSTOM_ICON,
      required: f.required === true,
      shown: true,
      custom: true,
    }))
    .filter((f) => f.label);
  return [...builtIn, ...custom];
}

// What gets saved: only the parts an admin can change.
export const toSavedFields = (list) =>
  list.map((f) =>
    f.custom
      ? {
          key: f.key,
          label: f.label.trim(),
          labelAr: (f.labelAr || "").trim(),
          required: Boolean(f.required),
          custom: true,
        }
      : {
          key: f.key,
          label: f.label.trim(),
          labelAr: (f.labelAr || "").trim(),
          required: Boolean(f.required),
          shown: f.shown !== false,
        },
  );

export const sameFields = (a, b) =>
  JSON.stringify(toSavedFields(a)) === JSON.stringify(toSavedFields(b));

export const FIELDS = mergeFields(null);

export function applyFieldSettings(saved) {
  FIELDS.splice(0, FIELDS.length, ...mergeFields(saved));
}

// One box from FIELDS by key ("order", "comment", "name", "phone" or an added box's key).
export const fieldOf = (key) => FIELDS.find((f) => f.key === key);

// The added boxes shown on the rating page.
export const customFields = () => FIELDS.filter((f) => f.custom);

// A box's wording in the page's language (an empty Arabic falls back to the English).
export const fieldText = (field, lang) =>
  (lang === "ar" && field.labelAr) || field.label;

// A box's placeholder: its wording; the name and phone add "(optional)" when they aren't required.
export const boxLabel = (label, required, optionalWord = "") =>
  !required && optionalWord ? `${label} (${optionalWord})` : label;

// A review's answers to added boxes ({ key: answer }) as [{ label, answer }] in the boxes' order; an answer to
// a box deleted since shows under "Other answer".
export function answersOf(review) {
  const saved = review?.answers;
  if (!saved || typeof saved !== "object") return [];
  const filled = (key) => typeof saved[key] === "string" && saved[key].trim();
  const known = customFields().filter((f) => filled(f.key));
  const gone = Object.keys(saved).filter(
    (key) => filled(key) && !known.some((f) => f.key === key),
  );
  return [
    ...known.map((f) => ({ label: f.label, answer: saved[f.key].trim() })),
    ...gone.map((key) => ({
      label: "Other answer",
      answer: saved[key].trim(),
    })),
  ];
}

// The same as one line: "Table: 4 · Car: Red".
export const answersText = (review) =>
  answersOf(review)
    .map(({ label, answer }) => `${label}: ${answer}`)
    .join(" · ");

// A phone number as typed, kept to numbers: Arabic digits (٠-٩, ۰-۹) become 0-9, letters and other signs
// are dropped; spaces stay, and a "+" only at the start (a country code).
export function phoneOnly(value) {
  return value
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[^\d+ ]/g, "")
    .replace(/(?!^)\+/g, "")
    .replace(/ {2,}/g, " ");
}
