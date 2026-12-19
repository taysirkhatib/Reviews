// THE EXTRA CUSTOMER PAGE: the reviews page (/#/reviews). Its words and switches are changed in Settings >
// Reviews page, saved in site_settings ("reviews_page"; supabase/schema.sql), and loaded by src/main.jsx
// before anything shows. A new site starts with the defaults in src/config/pages/.
//
// Everything saved is read through readReviewsPage, so a value that is missing, too long
// or of the wrong kind falls back to the default instead of breaking a page.

import { FEATURED_MAX, LOVES_MAX, NAME_MAX, TEXT_MAX, WORDS_MAX, WORD_MAX } from "../config/pages/limits";
import { LOVE_ICONS, REVIEWS_PAGE_DEFAULTS } from "../config/pages/reviewsPage";

// (the defaults and limits live in src/config/pages/; passed on here for the pages that read them from core)
export * from "../config/pages/limits";
export * from "../config/pages/reviewsPage";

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
    showBadges: flag(saved?.showBadges, d.showBadges),
    loves,
    showComments: flag(saved?.showComments, d.showComments),
    featured: readFeatured(saved?.featured),
    ctaTitle: text(saved?.ctaTitle, d.ctaTitle),
    ctaText: text(saved?.ctaText, d.ctaText),
    ctaButton: text(saved?.ctaButton, d.ctaButton, 30),
  };
}

// The live settings the pages read. Filled in by applyPageSettings (src/main.jsx) and after saving in Settings.
export const PAGES = { reviews: readReviewsPage(null) };

export function applyPageSettings({ reviews_page: reviews } = {}) {
  PAGES.reviews = readReviewsPage(reviews);
}
