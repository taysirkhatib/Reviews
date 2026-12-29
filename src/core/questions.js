import { QUESTIONS as FILE_QUESTIONS } from "@shop/questions";

// THE QUESTIONS AS THEY ARE SHOWN: tenants/<shop>/questions.js decides the questions the shop starts with (each
// one is a database column); owners (and super admin) can change how they read in Settings > Questions (wording, order,
// icon, required) and add up to ADDED_KEYS.length more, saved in the database (core/siteSettings.js). main.jsx loads
// that before the app appears.
//
// Everything that shows questions imports QUESTIONS from here, not from the shop's file. It is one shared list
// that applyQuestionSettings() refills in place, so read it while rendering, not once at import time.

export const LABEL_MAX = 60;
export const SHORT_MAX = 20;
export const REASON_MAX = 40; // one "What was wrong?" choice (same limit in supabase/schema.sql)
export const REASONS_MAX = 8; // choices per question
export const ORDER_MAX = 80; // "What was your order?" (same limit in supabase/schema.sql)

// The spare columns for questions added in Settings > Questions (supabase/schema.sql); deleting one erases its
// ratings (clear_question_ratings in supabase/roles.sql), so a question added later in its place starts clean.
export const ADDED_KEYS = ["q4", "q5"];
export const isAdded = (key) => ADDED_KEYS.includes(key);
export const QUESTIONS_MAX = FILE_QUESTIONS.length + ADDED_KEYS.length;
// A new question in the first free spare column (null when both are used); fresh: not saved yet.
export function newQuestion(list) {
  const key = ADDED_KEYS.find((k) => !list.some((q) => q.key === k));
  return key && { key, label: "", labelAr: "", short: "", icon: "star", required: true, reasons: [], reasonsAr: [], fresh: true };
}

// The icons to pick from for a question (names in src/ui/Icon.jsx).
export const QUESTION_ICONS = [
  "cup",
  "pizza",
  "sandwich",
  "sub",
  "chicken",
  "clock",
  "smile",
  "star",
  "heart",
  "sparkle",
  "car",
  "bag",
  "thumbUp",
  "tag",
  "user",
  "chat",
  "store",
  "gift",
  "scent",
  "hourglass",
];

// A question's "What was wrong?" choices, tidied: trimmed, no blanks or repeats, within the limits.
export function cleanReasons(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const clean = [];
  for (const item of list) {
    const reason = typeof item === "string" ? item.trim().slice(0, REASON_MAX) : "";
    if (!reason || seen.has(reason.toLowerCase())) continue;
    seen.add(reason.toLowerCase());
    clean.push(reason);
  }
  return clean.slice(0, REASONS_MAX);
}

// The "Other" choice at the end of every "What was wrong?" dropdown on the rating page (not in the
// questions' saved choices): picking it takes the customer to "Tell us more" to write it themselves.
export const OTHER_REASON = "Other";
export const isOther = (reason) => typeof reason === "string" && reason.trim().toLowerCase() === OTHER_REASON.toLowerCase();
// A question's choices as the dropdown shows them: "Other" last, once (the shop may have added it already).
export const withOther = (reasons = []) => [...reasons.filter((r) => !isOther(r)), OTHER_REASON];

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isMap = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);

// A question's Arabic choices, lined up with its (English) choices: "" where a choice has no Arabic.
// `map` is how they are written and saved: { "Too bitter": "مُرّة جدًا" }.
const arabicFor = (reasons, map) => reasons.map((reason) => (isMap(map) ? text(map[reason], REASON_MAX) : ""));

const copy = (list) =>
  list.map((q) => {
    const reasons = cleanReasons(q.reasons);
    return { ...q, labelAr: text(q.labelAr, LABEL_MAX), reasons, reasonsAr: arabicFor(reasons, q.reasonsAr) };
  });

// The questions exactly as the file has them.
export const fileQuestions = () => copy(FILE_QUESTIONS);

export const QUESTIONS = fileQuestions();

// The file's questions, reworded / reordered by `saved` ([{ key, label, labelAr, short, icon, required, reasons,
// reasonsAr }], in the order to show). A saved entry whose key isn't in the file is ignored (the question was removed),
// unless it is an added question (ADDED_KEYS); a file question missing from `saved` (added since) goes at the end, as
// the file has it.
export function mergeQuestions(saved, base = FILE_QUESTIONS) {
  if (!Array.isArray(saved) || !saved.length) return copy(base);
  const left = new Map(base.map((q) => [q.key, q]));
  const merged = [];
  for (const entry of saved) {
    const question =
      entry &&
      (left.get(entry.key) ||
        (isAdded(entry.key) && !merged.some((q) => q.key === entry.key) && { key: entry.key, label: "", short: "", icon: null }));
    if (!question) continue;
    left.delete(entry.key);
    // saved before choices existed: the file's choices
    const reasons = cleanReasons(Array.isArray(entry.reasons) ? entry.reasons : question.reasons);
    merged.push({
      ...question,
      label: text(entry.label, LABEL_MAX) || question.label,
      // saved before Arabic existed: the file's Arabic; saved empty: none (the English shows)
      labelAr: text(typeof entry.labelAr === "string" ? entry.labelAr : question.labelAr, LABEL_MAX),
      short: text(entry.short, SHORT_MAX) || question.short,
      icon: entry.icon === null ? null : QUESTION_ICONS.includes(entry.icon) ? entry.icon : question.icon,
      required: typeof entry.required === "boolean" ? entry.required : Boolean(question.required),
      reasons,
      reasonsAr: arabicFor(reasons, isMap(entry.reasonsAr) ? entry.reasonsAr : question.reasonsAr),
    });
  }
  return [...merged, ...copy(base.filter((q) => left.has(q.key)))];
}

// Shows `saved` everywhere (or the file's wording again for null / []).
export function applyQuestionSettings(saved) {
  QUESTIONS.splice(0, QUESTIONS.length, ...mergeQuestions(saved));
}

// What gets saved: only the parts that can be changed, in order.
export const toSaved = (list) =>
  list.map(({ key, label, labelAr, short, icon, required, reasons, reasonsAr }) => ({
    key,
    label: label.trim(),
    labelAr: (labelAr || "").trim(),
    short: short.trim(),
    icon: icon || null,
    required: Boolean(required),
    reasons: (reasons || []).map((reason) => reason.trim()),
    reasonsAr: Object.fromEntries(
      (reasons || [])
        .map((reason, i) => [reason.trim(), (reasonsAr?.[i] || "").trim()])
        .filter(([reason, arabic]) => reason && arabic)
    ),
  }));

// True when `list` reads exactly like the file (nothing to save).
export function sameAsFile(list) {
  const file = fileQuestions();
  return JSON.stringify(toSaved(list)) === JSON.stringify(toSaved(file));
}

// What a review's customer picked under "What was wrong?": [{ question, reason }] in the questions' order.
export function reasonsOf(review) {
  const picked = review?.reasons;
  if (!picked || typeof picked !== "object") return [];
  return QUESTIONS.filter((q) => typeof picked[q.key] === "string" && picked[q.key]).map((question) => ({
    question,
    reason: picked[question.key],
  }));
}

// The same as one line: "Too bitter", or "Coffee: Too bitter · Speed: Long wait" when there are several.
export function reasonsText(review) {
  const list = reasonsOf(review);
  if (list.length === 1) return list[0].reason;
  return list.map(({ question, reason }) => `${question.short || question.label}: ${reason}`).join(" · ");
}
