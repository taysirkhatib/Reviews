// THE EN / AR SWITCH on the rating page (/) and the suggestions & complaints page (/#/feedback).
// A small "EN | AR" pill sits in the top-right corner of both pages, in either language. Both pages always
// open in English (DEFAULT_LANGUAGE); AR lasts until the page is closed or reloaded.
//
// Rating page: only the form changes language (the questions, their boxes and the send button); the company
// name, its subtitle and "Your opinion matters!" stay as they are. Feedback page: every step changes (heading,
// the two choices, the writing step, the thank-you), except the company name, its subtitle and the script
// lines ("Talk to us", "Your opinion matters!"). The feedback page's own wording, in both languages, is in
// Settings > Feedback page (starting wording: config/pages/feedbackPage.js).
//
// The words of the form are below. The questions themselves are worded in Settings > Questions ("Question in
// Arabic" and an Arabic box next to each "What was wrong?" choice; the starting wording is in
// config/questions.js). Error lines are in src/errors/messages.js (RATE_AR, FEEDBACK_AR).
// Arabic text uses --font-arabic (Cairo, in config/palette.css; loaded by BRAND.fonts in config/brand.js).

export const LANGUAGES = [
  { code: "en", label: "EN", name: "English", dir: "ltr" },
  { code: "ar", label: "AR", name: "العربية", dir: "rtl" },
];
export const DEFAULT_LANGUAGE = "en"; // every visit starts here

export const WORDS = {
  en: {
    // rating page
    hints: ["Poor", "Okay", "Good", "Great", "Excellent"],
    stars: (n) => `${n} stars`,
    optional: "optional",
    whyLabel: "What was wrong?",
    whyPick: "Choose one",
    whyAbout: (question, reason) => `What was wrong with ${question}: ${reason || "nothing chosen"}`,
    other: "Other",
    order: "What was your order?",
    more: "Tell us more",
    moreOther: "Tell us what went wrong",
    phone: "Phone / WhatsApp (optional)",
    contactNote: "Sorry we missed the mark. Want us to make it right?",
    send: "SEND MY RATING",
    sending: "SENDING…",
    charLimit: (max) => `Max ${max} characters`,
    // suggestions & complaints page (the levels are FEEDBACK_LEVELS in config/pages/feedbackPage.js)
    suggestion: { ask: "Tell us your idea.", hint: "Start typing…", levelAsk: "How much do you want it?" },
    complaint: { ask: "Tell us what went wrong.", hint: "What happened, and roughly when?", levelAsk: "How bad was it?" },
    optionalNote: "(optional)",
    yourMessage: "Your message",
    atLeast: (min) => `At least ${min} characters`,
    submit: "SUBMIT",
    back: "Back",
    sent: "Sent. Thank you!",
    backToReviews: "Back to reviews",
    rateVisit: "Rate your visit",
    sendAnother: "Send another",
    pageOff: "This page isn't available right now.",
    rateInstead: "Rate your visit instead",
  },
  ar: {
    hints: ["ضعيف", "مقبول", "جيد", "رائع", "ممتاز"],
    stars: (n) => `${n} نجوم`,
    optional: "اختياري",
    whyLabel: "ما المشكلة؟",
    whyPick: "اختر واحدًا",
    whyAbout: (question, reason) => `ما المشكلة في ${question}: ${reason || "لم يتم الاختيار"}`,
    other: "أخرى",
    order: "ماذا كان طلبك؟",
    more: "أخبرنا المزيد",
    moreOther: "أخبرنا ما المشكلة",
    phone: "الهاتف / واتساب (اختياري)",
    contactNote: "نأسف لأننا لم نكن عند حسن ظنك. هل تريد أن نصلح الأمر؟",
    send: "أرسل تقييمي",
    sending: "جارٍ الإرسال…",
    charLimit: (max) => `الحد الأقصى ${max} حرفًا`,
    suggestion: { ask: "أخبرنا بفكرتك.", hint: "ابدأ الكتابة…", levelAsk: "ما مدى رغبتك بها؟" },
    complaint: { ask: "أخبرنا بما حدث.", hint: "ماذا حدث، ومتى تقريبًا؟", levelAsk: "ما مدى سوء الأمر؟" },
    optionalNote: "(اختياري)",
    yourMessage: "رسالتك",
    atLeast: (min) => `${min} أحرف على الأقل`,
    submit: "إرسال",
    back: "رجوع",
    sent: "تم الإرسال. شكرًا لك!",
    backToReviews: "العودة إلى التقييمات",
    rateVisit: "قيّم زيارتك",
    sendAnother: "أرسل رسالة أخرى",
    pageOff: "هذه الصفحة غير متاحة حاليًا.",
    rateInstead: "قيّم زيارتك بدلًا من ذلك",
    // shown for FEEDBACK_LEVELS, in the same order (the English words are what gets saved)
    levels: {
      suggestion: ["جميل لو وُجد", "أتمناها كثيرًا", "أرجوكم نفّذوها!"],
      complaint: ["أمر بسيط", "مزعج", "خطير"],
    },
  },
};
