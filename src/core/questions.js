import { QUESTIONS as FILE_QUESTIONS } from "../config/questions";

// THE QUESTIONS AS THEY ARE SHOWN: src/config/questions.js decides which questions exist (each one is a
// database column); admins can change how they read in Settings > Questions (wording, order, icon,
// required), saved in the database (core/siteSettings.js). main.jsx loads that before the app appears.
//
// Everything that shows questions imports QUESTIONS from here, not from config/. It is one shared list
// that applyQuestionSettings() refills in place, so read it while rendering, not once at import time.

export const LABEL_MAX = 60;
export const SHORT_MAX = 20;

// The icons an admin can pick for a question (names in src/ui/Icon.jsx).
export const QUESTION_ICONS = [
  "cup",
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
];

const copy = (list) => list.map((q) => ({ ...q }));

// The questions exactly as the file has them.
export const fileQuestions = () => copy(FILE_QUESTIONS);

export const QUESTIONS = fileQuestions();

const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

// The file's questions, reworded / reordered by `saved` ([{ key, label, short, icon, required }], in the
// order to show). A saved entry whose key isn't in the file is ignored (the question was removed);
// a file question missing from `saved` (added since) goes at the end, as the file has it.
export function mergeQuestions(saved, base = FILE_QUESTIONS) {
  if (!Array.isArray(saved) || !saved.length) return copy(base);
  const left = new Map(base.map((q) => [q.key, q]));
  const merged = [];
  for (const entry of saved) {
    const question = entry && left.get(entry.key);
    if (!question) continue;
    left.delete(entry.key);
    merged.push({
      ...question,
      label: text(entry.label, LABEL_MAX) || question.label,
      short: text(entry.short, SHORT_MAX) || question.short,
      icon: entry.icon === null ? null : QUESTION_ICONS.includes(entry.icon) ? entry.icon : question.icon,
      required: typeof entry.required === "boolean" ? entry.required : Boolean(question.required),
    });
  }
  return [...merged, ...copy(base.filter((q) => left.has(q.key)))];
}

// Shows `saved` everywhere (or the file's wording again for null / []).
export function applyQuestionSettings(saved) {
  QUESTIONS.splice(0, QUESTIONS.length, ...mergeQuestions(saved));
}

// What gets saved: only the parts an admin can change, in order.
export const toSaved = (list) =>
  list.map(({ key, label, short, icon, required }) => ({
    key,
    label: label.trim(),
    short: short.trim(),
    icon: icon || null,
    required: Boolean(required),
  }));

// True when `list` reads exactly like the file (nothing to save).
export function sameAsFile(list) {
  const file = fileQuestions();
  return JSON.stringify(toSaved(list)) === JSON.stringify(toSaved(file));
}
