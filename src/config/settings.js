// App-wide settings.
export const LOW_RATING_MAX = 2; // any question rated at or below this asks "What was wrong?", turns the line under name and phone into "make it right" (and goes to Follow-up); same as max_stars in supabase/telegram.sql
export const RATINGS_PER_HOUR = 3; // spam protection: ratings one phone can send per hour (same number in supabase/schema.sql)
export const BRANCH_RATINGS_PER_HOUR = 100; // flood protection: ratings one branch accepts per hour (the database decides: same number in supabase/schema.sql)

// Falling effect on the rating page: the themes admins can pick from in Settings > Effects (the pick itself is
// saved in the database; new shops start with it Off). "brand" is the shop's own theme, shown under its name,
// for shops whose folder has one (tenants/<shop>/effect.js). The themes themselves are in src/effects/themes.js.
export const EFFECT_THEMES = ["brand", "winter", "autumn", "ramadan", "spring"];
