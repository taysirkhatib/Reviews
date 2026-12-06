// KEEP REVIEWS: how long the database keeps reviews before deleting them every night (Settings > Data;
// the nightly run is at the end of supabase/schema.sql). Saved in site_settings as "retention": { months }.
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

// The moment before which reviews are deleted tonight, or null for forever.
export function keepCutoff(months, now = new Date()) {
  if (!months) return null;
  const cutoff = new Date(now);
  cutoff.setMonth(cutoff.getMonth() - months);
  return cutoff;
}
