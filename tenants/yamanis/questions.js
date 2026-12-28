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
// ── Database ────────────────────────────────────────────────────────────────────────────────────────────
// Every shop shares one reviews table, so the keys are its three question columns: speed, staff and coffee,
// each used once (they are only names: a restaurant's "Food quality" can use "coffee"). The build stops on any
// other key. Rewording, a new icon or a new order changes no data: old reviews stay with their key. Removing
// a question hides it; its old answers stay. Once a shop has reviews, don't give a key a different meaning
// (old ratings would be averaged into the new question): add the new one in Settings > Questions instead.
export const QUESTIONS = [
  { key: "speed", label: "Fast service", labelAr: "سرعة الخدمة", short: "Speed", icon: "clock", required: true },
  { key: "staff", label: "Friendly staff", labelAr: "لطف الموظفين", short: "Staff", icon: "smile", required: true },
  {
    key: "coffee", // (the food: the column's name is only a name)
    label: "Pizza & pasta",
    labelAr: "البيتزا والباستا",
    short: "Food",
    icon: "pizza",
    required: true,
    reasons: ["Not hot enough", "Too oily", "Not enough toppings"],
    reasonsAr: { "Not hot enough": "ليست ساخنة كفاية", "Too oily": "زيتها كثير", "Not enough toppings": "المكوّنات قليلة" },
  },
];
