// App-wide settings.
export const LOW_RATING_MAX = 2; // any question rated at or below this asks "What was wrong?" and a phone number (and goes to Follow-up); same as max_stars in supabase/telegram.sql
export const COUNTRY_CODE = "961"; // used for call/WhatsApp links when a number has none
export const RATINGS_PER_HOUR = 3; // spam protection: ratings one phone can send per hour (same number in supabase/schema.sql)
export const BRANCH_RATINGS_PER_HOUR = 100; // flood protection: ratings one branch accepts per hour (the database decides: same number in supabase/schema.sql)

// Falling effect on the rating page: the themes admins can pick from in Settings > Effects (the pick itself is
// saved in the database; new sites start with it Off). "brand" is coffee beans, takeaway cups and cinnamon,
// shown under the company's name (BRAND.name): leave it out for a company that doesn't serve coffee.
// The themes themselves are in src/effects/themes.js.
export const EFFECT_THEMES = ["brand", "winter", "autumn", "ramadan", "spring"];

// Fine arches in the owner dashboard's top-right corner (light and dark mode), like the rating page's lines.
// false = no lines on the dashboard. The drawing is DASHBOARD_ART in src/effects/lines.js.
export const DASHBOARD_LINES = true;
