// THE REVIEWS PAGE (/#/reviews): what a new site starts with. Admins change it in Settings > Reviews page
// (saved in the database), so this is only the starting point.
// The pictures a "What guests love" item can have (drawn in src/customer/components/LoveIcon.jsx).
export const LOVE_ICONS = ["fast", "staff", "frappe", "iced"];
export const LOVE_ICON_NAMES = { fast: "Fast cup", staff: "Two cups", frappe: "Frappe", iced: "Iced glass" };

export const REVIEWS_PAGE_DEFAULTS = {
  enabled: true,
  heading: "What our guests say",
  showLoves: true,
  // launch mode: while real reviews are still few, every item shows with lovesBadge instead of its mention count
  // (no numbers are made up); switch it off in Settings and the real counts show
  lovesLaunch: false,
  lovesBadge: "GUEST FAVOURITE",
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
