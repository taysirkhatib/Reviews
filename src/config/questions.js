// QUESTIONS: what customers rate (1–5 stars each), in the order shown. The rating form, every dashboard
// tab, the charts and the CSV / PDF exports all read this list.
//
// Admins can change label, short, icon, required and the order in the website (Settings > Questions);
// that is saved in the database and wins over what is written here. This file decides WHICH questions
// exist (adding / removing one), and the wording a new company starts with. Settings > Questions can add 2
// more on top of these, in the spare q4 / q5 columns (ADDED_KEYS in src/core/questions.js); don't use those keys here. "ORIGINAL WORDING" in
// Settings goes back to what is written here.
//
//   key       the database column the answer is saved in (see "Database" below). Never change it for an
//             existing question.
//   label     the question as customers see it; also the column title in the dashboard and exports.
//   labelAr   the question in Arabic, shown when a customer switches the form to AR (config/language.js).
//             Leave it out or "" to show the English label there too.
//   short     a compact name for tight spots (Follow-up table, calendar cards).
//   icon      the small icon next to the question: cup, clock, smile, star, heart, sparkle, car, bag,
//             thumbUp, tag, user, chat, store (QUESTION_ICONS in src/core/questions.js), or null.
//   required  true = the form won't send until it is answered.
//   reasons   optional: the choices of a "What was wrong?" dropdown shown under the question when it is
//             rated LOW_RATING_MAX or less ("Other" is added last on its own). Leave it out or [] for none.
//             Admins can change the choices in Settings > Questions. Saved with each review as the words
//             the customer picked (the "reasons" column), so rewording a choice later keeps old answers.
//   reasonsAr optional: each choice in Arabic, { "English choice": "Arabic" }. An Arabic customer sees these,
//             but the English choice is what gets saved, so the dashboard reads the same in both languages.
//
// The "overall" rating is not a question: it is the rounded average of the answers, saved with each review.
//
// ── Database (each deployment's own Supabase project) ───────────────────────────────────────────────────
// No Supabase change needed:
//   * rewording a label / short name, changing the icon, or reordering the list. Old reviews stay with
//     their question because they are stored under its key.
//   * removing a question: it disappears from the form and dashboard; its old answers stay in the database.
//
// Supabase change needed (SQL Editor), BEFORE publishing the new list:
//   * adding a question: add a column named exactly like its key, e.g. for key "cleanliness":
//       alter table public.reviews add column cleanliness int check (cleanliness between 1 and 5);
//     Without it, sending a rating fails ("Could not find the 'cleanliness' column").
//   * a question that now measures something different (e.g. "Coffee quality" becomes "Food quality"):
//     don't reuse the old key, or old coffee ratings get averaged into food. Add a new key and column as
//     above and remove the old entry from this list (its old answers stay in the database).
// Keys: lowercase letters, digits and _ only, starting with a letter (they are SQL column names).
// A new company starts from supabase/schema.sql: make its question columns match this list there.
export const QUESTIONS = [
  { key: "speed", label: "Speed Service", labelAr: "سرعة الخدمة", short: "Speed", icon: "clock", required: true },
  { key: "staff", label: "Friendly staff", labelAr: "لطف الموظفين", short: "Staff", icon: "smile", required: true },
  {
    key: "coffee",
    label: "Coffee quality",
    labelAr: "جودة القهوة",
    short: "Coffee",
    icon: "cup",
    required: true,
    reasons: ["Too bitter", "Too weak", "Not hot enough"],
    reasonsAr: { "Too bitter": "مُرّة جدًا", "Too weak": "خفيفة جدًا", "Not hot enough": "ليست ساخنة كفاية" },
  },
];
