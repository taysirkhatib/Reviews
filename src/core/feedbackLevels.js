// The levels a guest can pick on the feedback page, mildest first. A message stores the words; the dashboard
// sorts by their place here (1–3; 0 when none was picked or the words are no longer in the list).
// (Its own file so the guest page doesn't load the database client that core/feedback.js uses.)
export const FEEDBACK_LEVELS = {
  suggestion: ["Nice to have", "Would love it", "Please do it!"],
  complaint: ["Small thing", "Annoying", "Serious"],
};

export const levelOf = (row) => (FEEDBACK_LEVELS[row.kind] || []).indexOf(row.level) + 1;
