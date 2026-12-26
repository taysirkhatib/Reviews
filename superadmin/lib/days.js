// DAYS AND TIMES: a day is text, "2026-12-24", in this computer's own time zone, so days sort and compare as text;
// a moment is what the database gives ("2026-12-24T09:05:00+00:00")
const pad = (n) => String(n).padStart(2, "0");
export const iso = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const today = () => iso(new Date());
export const at = (day) => new Date(`${day}T00:00`);
export const cityOf = (zone) => zone.split("/").pop().replaceAll("_", " ");
export const ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

export function shift(day, days) {
  const date = at(day);
  date.setDate(date.getDate() + days);
  return iso(date);
}
export const inDays = (n) => shift(today(), n);
// how many days from b to a
export const gap = (a, b) => Math.round((at(a) - at(b)) / 864e5);

// the same day some months later; 31 Jan + 1 is the last day of February
export function addMonths(day, months) {
  const [y, m, d] = day.split("-").map(Number);
  const last = new Date(y, m + months, 0).getDate();
  return iso(new Date(y, m - 1 + months, Math.min(d, last)));
}

export const DAY = { day: "numeric", month: "short", year: "numeric" };
export const DAY_MONTH = { day: "numeric", month: "short" };
export const show = (day, options = DAY) => at(day).toLocaleDateString("en-GB", options);
export const monthOf = (day) => day.slice(0, 7);
export const monthName = (month, options = { month: "long", year: "numeric" }) => at(`${month}-01`).toLocaleDateString("en-GB", options);
export const lastDay = (month) => shift(addMonths(`${month}-01`, 1), -1);

// ── moments ──
export const dayOf = (moment) => iso(new Date(moment));
export const clock = (moment) => {
  const date = new Date(moment);
  return `${date.getHours()}:${pad(date.getMinutes())}`;
};
// "Today", "Yesterday", "3 Dec", "3 Dec 2025"
export function dayName(day) {
  const ago = gap(today(), day);
  if (ago === 0) return "Today";
  if (ago === 1) return "Yesterday";
  return show(day, day.slice(0, 4) === today().slice(0, 4) ? DAY_MONTH : DAY);
}
// "Today 9:05"
export const when = (moment) => `${dayName(dayOf(moment))} ${clock(moment)}`;
// "Now", "5 minutes ago", "2 hours ago", then the day
export function ago(moment) {
  const minutes = Math.floor((Date.now() - new Date(moment)) / 6e4);
  if (minutes < 1) return "Now";
  if (minutes < 60) return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours} ${hours === 1 ? "hour" : "hours"} ago` : dayName(dayOf(moment));
}
