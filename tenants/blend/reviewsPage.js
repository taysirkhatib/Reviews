// THE REVIEWS PAGE (/#/reviews): what the shop starts with. Admins change it in Settings > Reviews page
// (saved in the database), so this is only the starting point.
// The pictures a saved "What guests love" item could have (the part the badges replaced; its words still
// pick the word highlighted in each top comment).
export const LOVE_ICONS = ["fast", "staff", "frappe", "iced"];

// The names a top comment shows when no name was typed for it in Settings: one of these, picked by the comment
// itself, so each comment keeps the same name every time the page opens.
export const COMMENT_NAMES = ["Blend Lover", "Blend's Lovely Client", "Blend's Customer", "Blend's Addict"];

export function commentNameFor(id) {
  let hash = 0;
  for (const ch of String(id)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return COMMENT_NAMES[hash % COMMENT_NAMES.length];
}

export const REVIEWS_PAGE_DEFAULTS = {
  enabled: false, // opened in super admin, once there are enough reviews
  heading: "What our guests say",
  // "Earned by our guests": badges with the real number of reviews, the best-rated question and the five-star visits
  showBadges: true,
  // the words that get highlighted in the top comments (one list per item)
  loves: [
    { label: "Fast service", icon: "fast", words: ["fast", "quick", "speed"], quote: "" },
    { label: "Friendly staff", icon: "staff", words: ["friendly", "staff", "smile", "team"], quote: "" },
    { label: "Caramel frappe", icon: "frappe", words: ["frappe"], quote: "" },
    { label: "Iced coffee", icon: "iced", words: ["iced", "cold brew"], quote: "" },
  ],
  showComments: true,
  // picked in Settings: [{ id: review id, name: shown name or "" (then commentNameFor(id) shows) }]
  featured: [],
  ctaTitle: "Your opinion matters!",
  ctaText: "Pull up to the window and tell us.",
  ctaButton: "Rate your visit",
};
