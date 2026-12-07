import { fileQuestions, QUESTIONS } from "../../../core/questions";
import { averageScore, percent } from "../../../core/format";
import { LOW_RATING_MAX } from "../../../config/settings";
import { chartDays } from "./timeFilter";

// NUMBERS SHARED BY THE UPGRADED TABS: the period before, daily buckets, how happy customers were, short times.

const DAY = 864e5;

// The same length of time just before `range` ({ from, to } Dates, to = null for "until now"), or null
// for "All time". Today 00:00 → now compares with yesterday 00:00 → the same time yesterday.
export function previousRange(range, now = new Date()) {
  if (!range.from) return null;
  const end = range.to || now;
  const length = end - range.from;
  return { from: new Date(range.from - length), to: new Date(range.from) };
}

// "vs the 30 days before", "vs yesterday"… for the time filter's value.
export function compareText(time, range) {
  if (time.preset === "all" || !range.from) return "";
  if (time.preset === "today") return "vs yesterday";
  if (time.preset === "yesterday" || time.preset === "day") return "vs the day before";
  const days = Math.round(((range.to || new Date()) - range.from) / DAY);
  return days <= 1 ? "vs the day before" : `vs the ${days} days before`;
}

// One bucket per chart day: { date, list } (the reviews of that day).
export function dailyBuckets(reviews, range) {
  const buckets = chartDays(reviews, range).map((date) => ({ date, list: [] }));
  const index = new Map(buckets.map((b, i) => [b.date.toDateString(), i]));
  reviews.forEach((review) => {
    const i = index.get(new Date(review.created_at).toDateString());
    if (i !== undefined) buckets[i].list.push(review);
  });
  return buckets;
}

// How happy: unhappy (1–2 ★), okay (3 ★), happy (4–5 ★), as counts and whole percents.
export function splitOf(values) {
  const rated = values.filter(Boolean);
  const unhappy = rated.filter((v) => v <= 2).length;
  const okay = rated.filter((v) => v === 3).length;
  const happy = rated.length - unhappy - okay;
  return {
    n: rated.length,
    counts: [unhappy, okay, happy],
    pct: [percent(unhappy, rated.length), percent(okay, rated.length), percent(happy, rated.length)],
  };
}

// The rounded rating of a review (its services' average), 1–5.
export const roundedScore = (review) => Math.min(5, Math.max(1, Math.round(averageScore([review])) || review.overall || 1));

// Any service rated at or below LOW_RATING_MAX (or, for old reviews without services, a phone number left).
export function isLow(review) {
  const ratings = QUESTIONS.map((q) => review[q.key]).filter(Boolean);
  return ratings.length ? ratings.some((r) => r <= LOW_RATING_MAX) : Boolean(review.contact_phone);
}

// Each question's line colour follows the question (its place in src/config/questions.js), so reordering or
// rewording questions in Settings never repaints them.
export function colorOf(key) {
  const at = fileQuestions().findIndex((q) => q.key === key);
  return `var(--chart-${(Math.max(0, at) % 6) + 1})`;
}

// "just now", "20 min", "3 h", "yesterday", "Mon", "Dec 3"
export function shortAgo(iso, now = new Date()) {
  const date = new Date(iso);
  const minutes = Math.round((now - date) / 6e4);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min`;
  const startToday = new Date(now);
  startToday.setHours(0, 0, 0, 0);
  if (date >= startToday) return `${Math.round(minutes / 60)} h`;
  if (date >= new Date(startToday - DAY)) return "yesterday";
  if (date >= new Date(startToday - 6 * DAY)) return date.toLocaleDateString([], { weekday: "short" });
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

// "▲ 0.2" / "▼ 3 pts" / "same" for a change; good: whether going up is good news.
export function changeOf(now, before, { unit = "", digits = 0, upIsGood = true, sameBelow = 0 } = {}) {
  if (before == null || now == null || Number.isNaN(before) || Number.isNaN(now)) return null;
  const diff = now - before;
  const size = Math.abs(diff);
  if (size <= sameBelow || size.toFixed(digits) === (0).toFixed(digits)) return { text: "same", tone: "flat" };
  const text = `${diff > 0 ? "▲" : "▼"} ${size.toFixed(digits)}${unit}`;
  return { text, tone: (diff > 0) === upIsGood ? "up" : "down" };
}
