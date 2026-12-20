// THE dashboard time filter (in the top toolbar). It decides which reviews are loaded, so every tab follows it.
export const TIME_PRESETS = [
  ["today", "Today"],
  ["yesterday", "Yesterday"],
  ["7", "Last 7 days"],
  ["30", "Last 30 days"],
  ["90", "Last 90 days"],
  ["all", "All time"],
  ["day", "Pick a day"],
  ["range", "Date range"],
];

// preset: one of the ids above. from / to: "YYYY-MM-DD" values from a date picker.
export const DEFAULT_TIME = { preset: "30", from: "", to: "" };

// "YYYY-MM-DD" (local date) <-> Date helpers
export const toIsoDay = (date) => date.toLocaleDateString("en-CA");
const localMidnight = (iso) => new Date(`${iso}T00:00:00`);
function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}
function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

// A readable label for a time filter, e.g. "Last 7 days" or "Oct 1, 2026 – Oct 7, 2026".
export function describeTime({ preset, from, to }) {
  const day = (iso) => localMidnight(iso).toLocaleDateString([], { dateStyle: "medium" });
  if (preset === "day" && from) return day(from);
  if (preset === "range" && (from || to)) return `${from ? day(from) : "…"} – ${to ? day(to) : "today"}`;
  return TIME_PRESETS.find(([id]) => id === preset)[1];
}

// The filter as { from, to } Dates (from inclusive, to exclusive; null = open-ended), in whole local days.
// "Last 7 days" = today and the 6 days before it.
export function timeRange({ preset, from, to }) {
  const today = startOfToday();
  if (preset === "today") return { from: today, to: null };
  if (preset === "yesterday") return { from: addDays(today, -1), to: today };
  if (preset === "day") {
    return from ? { from: localMidnight(from), to: addDays(localMidnight(from), 1) } : { from: null, to: null };
  }
  if (preset === "range") {
    return { from: from ? localMidnight(from) : null, to: to ? addDays(localMidnight(to), 1) : null };
  }
  if (preset === "all") return { from: null, to: null };
  return { from: addDays(today, 1 - Number(preset)), to: null }; // "7", "30" or "90"
}

// Calendar days to plot in the charts: the chosen range, or for open-ended ranges
// from the oldest loaded review (between 7 and 90 days, ending today).
export const chartDays = (reviews, range) =>
  chartDaysFrom(reviews.length ? reviews[reviews.length - 1].created_at : null, range);

// The same from the oldest review's time (ISO, or null for none): what the database's totals give.
export function chartDaysFrom(oldestAt, range) {
  const end = range.to ? addDays(range.to, -1) : startOfToday();
  let start = range.from;
  if (!start) {
    const oldest = oldestAt ? new Date(oldestAt) : new Date(end);
    oldest.setHours(0, 0, 0, 0);
    start = oldest;
    if (start > addDays(end, -6)) start = addDays(end, -6);
    if (start < addDays(end, -89)) start = addDays(end, -89);
  }
  const days = [];
  // compared as dates, not times: on a daylight-saving day local midnight may not exist (it becomes 01:00)
  for (let d = new Date(start); toIsoDay(d) <= toIsoDay(end); d = addDays(d, 1)) days.push(d);
  return days;
}
