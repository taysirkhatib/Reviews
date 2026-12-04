// App-wide settings.
export const LOW_RATING_MAX = 3; // any question rated at or below this asks for name and phone (and goes to Follow-up)
export const COUNTRY_CODE = "961"; // used for call/WhatsApp links when a number has none
export const RATINGS_PER_HOUR = 10; // spam protection: ratings one phone can send per hour (same number in supabase/schema.sql)
