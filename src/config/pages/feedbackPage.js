// THE SUGGESTIONS & COMPLAINTS PAGE (/#/feedback): what a new site starts with. Admins change the words in
// Settings > Feedback page (saved in the database), so this is only the starting point.
// Each line has an Arabic twin (…Ar), shown when a guest switches the page to AR (config/language.js).
export const FEEDBACK_PAGE_DEFAULTS = {
  enabled: true,
  heading: "What would you like to share?",
  intro: "Pick one. It only takes a minute.",
  suggestionLabel: "Suggestion",
  suggestionText: "An idea to make us better",
  complaintLabel: "Complaint",
  complaintText: "Something was not right",
  suggestionThanks: "The team will read your idea. Thanks for helping us grow.",
  complaintThanks: "We are sorry it happened. The team will look into it today.",
  headingAr: "ماذا تودّ أن تشاركنا؟",
  introAr: "اختر واحدًا. لن يستغرق الأمر سوى دقيقة.",
  suggestionLabelAr: "اقتراح",
  suggestionTextAr: "فكرة تجعلنا أفضل",
  complaintLabelAr: "شكوى",
  complaintTextAr: "شيء لم يكن على ما يرام",
  suggestionThanksAr: "سيقرأ الفريق فكرتك. شكرًا لمساعدتنا على التطوّر.",
  complaintThanksAr: "نأسف لما حدث. سيتابع الفريق الأمر اليوم.",
};

// The levels a guest can pick when writing, mildest first. A message stores the words; the dashboard sorts by
// their place here (core/pages.js, levelOf). Rewording one keeps old messages, which then show without a level.
export const FEEDBACK_LEVELS = {
  suggestion: ["Nice to have", "Would love it", "Please do it!"],
  complaint: ["Small thing", "Annoying", "Serious"],
};
