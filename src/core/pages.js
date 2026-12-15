// THE TWO EXTRA CUSTOMER PAGES: the reviews page (/#/reviews) and the suggestions & complaints page
// (/#/feedback). Their words and switches are changed in Settings > Reviews page and Settings > Feedback page,
// saved in site_settings ("reviews_page", "feedback_page"; supabase/schema.sql), and loaded by src/main.jsx
// before anything shows. A new site starts with the defaults below.
//
// Everything saved is read through readReviewsPage / readFeedbackPage, so a value that is missing, too long
// or of the wrong kind falls back to the default instead of breaking a page.

export const TEXT_MAX = 80; // a heading or a line on the pages
export const LOVES_MAX = 4; // "What guests love" items
export const WORDS_MAX = 8; // words counted per item
export const WORD_MAX = 30;
export const FEATURED_MAX = 16; // comments shown on the reviews page (the database shows at most 16)
export const NAME_MAX = 30; // the name shown on a picked comment

// The pictures a "What guests love" item can have (drawn in src/customer/components/LoveIcon.jsx).
export const LOVE_ICONS = ["fast", "staff", "frappe", "iced"];
export const LOVE_ICON_NAMES = { fast: "Fast cup", staff: "Two cups", frappe: "Frappe", iced: "Iced glass" };

export const REVIEWS_PAGE_DEFAULTS = {
  enabled: true,
  heading: "What our guests say",
  showLoves: true,
  loves: [
    { label: "Fast service", icon: "fast", words: ["fast", "quick", "speed"], quote: "" },
    { label: "Friendly staff", icon: "staff", words: ["friendly", "staff", "smile", "team"], quote: "" },
    { label: "Caramel frappe", icon: "frappe", words: ["frappe"], quote: "" },
    { label: "Iced coffee", icon: "iced", words: ["iced", "cold brew"], quote: "" },
  ],
  showComments: true,
  // picked in Settings: [{ id: review id, name: shown name or "" }]
  featured: [],
  ctaTitle: "Your opinion matters!",
  ctaText: "Pull up to the window and tell us.",
  ctaButton: "Rate your visit",
  showFeedbackLink: true,
};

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
};

const text = (value, fallback, max = TEXT_MAX) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : fallback;
const flag = (value, fallback) => (typeof value === "boolean" ? value : fallback);

// "fast, quick" or ["fast", "quick"] → ["fast", "quick"]: trimmed, lower case, no repeats, within the limits.
export function cleanWords(words) {
  const list = Array.isArray(words) ? words : typeof words === "string" ? words.split(",") : [];
  const seen = new Set();
  return list
    .map((word) => (typeof word === "string" ? word.trim().toLowerCase().slice(0, WORD_MAX) : ""))
    .filter((word) => word.length >= 2 && !seen.has(word) && seen.add(word))
    .slice(0, WORDS_MAX);
}

function readLove(saved) {
  const label = text(saved?.label, "", 40);
  if (!label) return null;
  return {
    label,
    icon: LOVE_ICONS.includes(saved?.icon) ? saved.icon : "fast",
    words: cleanWords(saved?.words),
    quote: text(saved?.quote, "", TEXT_MAX),
  };
}

function readFeatured(saved) {
  if (!Array.isArray(saved)) return [];
  const seen = new Set();
  return saved
    .filter((item) => typeof item?.id === "string" && /^[\w-]{1,64}$/.test(item.id) && !seen.has(item.id) && seen.add(item.id))
    .map((item) => ({ id: item.id, name: text(item.name, "", NAME_MAX) }))
    .slice(0, FEATURED_MAX);
}

export function readReviewsPage(saved) {
  const d = REVIEWS_PAGE_DEFAULTS;
  const loves = Array.isArray(saved?.loves) ? saved.loves.map(readLove).filter(Boolean).slice(0, LOVES_MAX) : d.loves;
  return {
    enabled: flag(saved?.enabled, d.enabled),
    heading: text(saved?.heading, d.heading),
    showLoves: flag(saved?.showLoves, d.showLoves),
    loves,
    showComments: flag(saved?.showComments, d.showComments),
    featured: readFeatured(saved?.featured),
    ctaTitle: text(saved?.ctaTitle, d.ctaTitle),
    ctaText: text(saved?.ctaText, d.ctaText),
    ctaButton: text(saved?.ctaButton, d.ctaButton, 30),
    showFeedbackLink: flag(saved?.showFeedbackLink, d.showFeedbackLink),
  };
}

export function readFeedbackPage(saved) {
  const d = FEEDBACK_PAGE_DEFAULTS;
  const out = { enabled: flag(saved?.enabled, d.enabled) };
  for (const key of Object.keys(d)) {
    if (key !== "enabled") out[key] = text(saved?.[key], d[key], key.endsWith("Label") ? 24 : key.endsWith("Thanks") ? 140 : TEXT_MAX);
  }
  return out;
}

// The live settings the pages read. Filled in by applyPageSettings (src/main.jsx) and after saving in Settings.
export const PAGES = { reviews: readReviewsPage(null), feedback: readFeedbackPage(null) };

export function applyPageSettings({ reviews_page: reviews, feedback_page: feedback } = {}) {
  PAGES.reviews = readReviewsPage(reviews);
  PAGES.feedback = readFeedbackPage(feedback);
}
