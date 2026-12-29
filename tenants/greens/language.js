// THE EN / AR SWITCH on the rating page (/). A small "EN | AR" pill sits in the top-right corner, in either
// language. The page always opens in English (DEFAULT_LANGUAGE); AR lasts until the page is closed or reloaded.
//
// Only the form changes language (the questions, their boxes and the send button); the company name, its
// subtitle and "Your opinion matters!" stay as they are.
//
// The words of the form are below. The boxes under the questions (order, "Tell us more", name, phone) are
// worded in fields.js and Settings > Questions. The questions themselves are worded in Settings > Questions ("Question in
// Arabic" and an Arabic box next to each "What was wrong?" choice; the starting wording is in
// questions.js). Error lines are in src/errors/messages.js (RATE_AR).
// Arabic text uses --font-arabic (in palette.css; loaded by BRAND.fonts in brand.js).

export const LANGUAGES = [
  { code: "en", label: "EN", name: "English", dir: "ltr" },
  { code: "ar", label: "AR", name: "العربية", dir: "rtl" },
];
export const DEFAULT_LANGUAGE = "en"; // every visit starts here

export const WORDS = {
  en: {
    // rating page
    line: "Your opinion matters!", // under the shop's name; the same in both languages
    how: "How did you get your order?", // asked first by the takeaway / delivery QR code
    pickup: "Takeaway",
    delivery: "Delivery",
    howChange: "Change",
    hints: ["Poor", "Okay", "Good", "Great", "Excellent"],
    stars: (n) => `${n} stars`,
    optional: "optional",
    whyLabel: "What was wrong?",
    whyPick: "Choose one",
    whyAbout: (question, reason) => `What was wrong with ${question}: ${reason || "nothing chosen"}`,
    other: "Other",
    moreOther: "Tell us what went wrong",
    contactNote: "Sorry we missed the mark. Want us to make it right?", // under name and phone, after a low rating
    goodNote: "Leave your number to get discounts and offers.", // the same place, after a good rating
    send: "SEND MY RATING",
    sending: "SENDING…",
    // the page after sending
    thanks: "Thank you!",
    thanksText: "We truly appreciate your feedback.",
    soon: "We'll be in touch soon.", // after a low rating
    charLimit: (max) => `Max ${max} characters`,
  },
  ar: {
    how: "كيف استلمت طلبك؟",
    pickup: "تيك أواي",
    delivery: "توصيل",
    howChange: "تغيير",
    hints: ["ضعيف", "مقبول", "جيد", "رائع", "ممتاز"],
    stars: (n) => `${n} نجوم`,
    optional: "اختياري",
    whyLabel: "ما المشكلة؟",
    whyPick: "اختر واحدًا",
    whyAbout: (question, reason) => `ما المشكلة في ${question}: ${reason || "لم يتم الاختيار"}`,
    other: "أخرى",
    moreOther: "أخبرنا ما المشكلة",
    contactNote: "نأسف لأننا لم نكن عند حسن ظنك. هل تريد أن نصلح الأمر؟",
    goodNote: "اترك رقمك لتصلك الخصومات والعروض.",
    send: "أرسل تقييمي",
    sending: "جارٍ الإرسال…",
    thanks: "شكرًا لك!",
    thanksText: "نقدّر رأيك كثيرًا.",
    soon: "سنتواصل معك قريبًا.",
    charLimit: (max) => `الحد الأقصى ${max} حرفًا`,
  },
};
