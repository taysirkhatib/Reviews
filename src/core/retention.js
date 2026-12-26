// KEEP REVIEWS: how long the database keeps reviews before deleting them every night (super admin > Data;
// the nightly run is delete_old_reviews() in supabase/migrations/001_shops.sql). Saved in site_settings as "retention": { months }.
// 0 = forever. Keep the choices in step with kept_months() in schema.sql.
export const KEEP_CHOICES = [6, 12, 24, 36, 0];
export const DEFAULT_KEEP = 12; // nothing saved = 1 year

// The saved choice ({ months } or null), as a valid number of months.
export const readKeep = (saved) => (KEEP_CHOICES.includes(saved?.months) ? saved.months : DEFAULT_KEEP);

// "6 months", "1 year", "2 years", "Forever"
export function keepLabel(months) {
  if (!months) return "Forever";
  if (months % 12) return `${months} months`;
  return months === 12 ? "1 year" : `${months / 12} years`;
}
