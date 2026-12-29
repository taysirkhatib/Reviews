// QUESTIONS: what customers rate (1–5 stars each), in the order shown. The rating form, every dashboard
// tab, the charts and the CSV / PDF exports all read this list.
//
// Admins can change label, short, icon, required and the order in the website (Settings > Questions);
// that is saved in the database and wins over what is written here. This file decides which of the three
// question columns the shop uses, and the wording it starts with. Settings > Questions can add 2 more on top
// of these, in the spare q4 / q5 columns (ADDED_KEYS in src/core/questions.js); don't use those keys here.
// "ORIGINAL WORDING" in Settings goes back to what is written here.
//
//   key       the database column the answer is saved in (see "Database" below). Never change it for an
//             existing question.
//   label     the question as customers see it; also the column title in the dashboard and exports.
//   labelAr   the question in Arabic, shown when a customer switches the form to AR (language.js).
//             Leave it out or "" to show the English label there too.
//   short     a compact name for tight spots (Follow-up table, calendar cards).
//   icon      the small icon next to the question: a name of QUESTION_ICONS (src/core/questions.js), or null.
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
// ── Database ────────────────────────────────────────────────────────────────────────────────────────────
// Every shop shares one reviews table, so the keys are its three question columns: speed, staff and coffee,
// each used once (they are only names: a restaurant's "Food quality" can use "coffee"). The build stops on any
// other key. Rewording, a new icon or a new order changes no data: old reviews stay with their key. Removing
// a question hides it; its old answers stay. Once a shop has reviews, don't give a key a different meaning
// (old ratings would be averaged into the new question): add the new one in Settings > Questions instead.
export const QUESTIONS = [
  // (the keys are only the names of the columns)
  {
    key: "speed",
    label: "Scent quality",
    labelAr: "جودة الرائحة",
    short: "Scent",
    icon: "scent",
    required: true,
    reasons: ["Too strong", "Too light", "Not as described"],
    reasonsAr: { "Too strong": "قوية جدًا", "Too light": "خفيفة جدًا", "Not as described": "ليست كما وُصفت" },
  },
  {
    key: "staff",
    label: "Long-lasting scent",
    labelAr: "ثبات الرائحة",
    short: "Lasting",
    icon: "hourglass",
    required: true,
    reasons: ["Faded within days", "Weak from the start", "Only near the bottle"],
    reasonsAr: { "Faded within days": "اختفت خلال أيام", "Weak from the start": "خفيفة من البداية", "Only near the bottle": "تُشمّ قرب الزجاجة فقط" },
  },
  { key: "coffee", label: "Packaging quality", labelAr: "جودة التغليف", short: "Packaging", icon: "gift", required: true },
];
