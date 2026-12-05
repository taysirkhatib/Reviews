// App-wide settings.
export const LOW_RATING_MAX = 3; // any question rated at or below this asks for name and phone (and goes to Follow-up)
export const COUNTRY_CODE = "961"; // used for call/WhatsApp links when a number has none
export const RATINGS_PER_HOUR = 10; // spam protection: ratings one phone can send per hour (same number in supabase/schema.sql)

// Falling effect on the rating page: the themes admins can pick from in Settings > Effects (the pick itself is
// saved in the database; new sites start with it Off). "brand" is coffee beans, takeaway cups and cinnamon,
// shown under the company's name (BRAND.name): leave it out for a company that doesn't serve coffee.
// The themes themselves are in src/effects/themes.js.
export const EFFECT_THEMES = ["brand", "winter", "autumn", "ramadan", "spring"];
