// THE DASHBOARD'S NUMBERS as totals: what supabase/dashboard.sql (dashboard_stats) sends, so the dashboard
// no longer needs every review of the period. summarize() is the same maths in the browser, used until that
// file has been run in Supabase (and by the tests): keep the two in step.
//
// A total ("group"): { n, ans_sum, ans_n, ov_sum, satisfied, low, pending, comments, ov: [unhappy, okay, happy],
//   spread: [1★ … 5★], q: { key: [sum, answers, unhappy, okay, happy] } }; the stats: { all, days: [group + day],
//   branches: [group + branch], oldest }. Plain JS only (no imports), so tests can run it as it is.

const EMPTY = { n: 0, ans_sum: 0, ans_n: 0, ov_sum: 0, satisfied: 0, low: 0, pending: 0, comments: 0, ov: [0, 0, 0], spread: [0, 0, 0, 0, 0], q: {} };
export const emptyGroup = () => ({ ...EMPTY, ov: [0, 0, 0], spread: [0, 0, 0, 0, 0], q: {} });

// The average rating, like averageScore(): every question answer, or the overall ratings when there are none.
export const avgOf = (g) => (!g || !g.n ? 0 : g.ans_n ? g.ans_sum / g.ans_n : g.ov_sum / g.n);

// One question's average, like average(rows, key): 0 when nobody answered it.
export function questionAvg(g, key) {
  const q = g?.q?.[key];
  return q && q[1] ? q[0] / q[1] : 0;
}
export const questionAnswered = (g, key) => Boolean(g?.q?.[key]?.[1]);

// How happy: { n, counts: [unhappy 1–2 ★, okay 3 ★, happy 4–5 ★], pct: [whole percents] }.
export function splitFrom(counts = [0, 0, 0]) {
  const n = counts[0] + counts[1] + counts[2];
  const pct = (part) => (n ? Math.round((part / n) * 100) : 0);
  return { n, counts, pct: counts.map(pct) };
}
export const questionSplit = (g, key) => splitFrom(g?.q?.[key] ? g.q[key].slice(2, 5) : [0, 0, 0]);

// "YYYY-MM-DD" of a moment in the browser's time zone (the days the database is asked to count in).
const localDay = (iso) => new Date(iso).toLocaleDateString("en-CA");

// The totals worked out in the browser from the reviews themselves (newest first), the same way the database
// does. questions: the question keys; lowMax: LOW_RATING_MAX. daysFrom: "YYYY-MM-DD" before which days are
// left out (null = all), like the database's 90-day limit for All time.
export function summarize(reviews, questions, lowMax, daysFrom = null) {
  const all = emptyGroup();
  const days = new Map();
  const branches = new Map();
  const add = (g, r) => {
    const answers = questions.map((key) => r[key]).filter((v) => v != null && v !== 0);
    const ansSum = answers.reduce((a, b) => a + b, 0);
    const low = answers.length ? answers.some((v) => v <= lowMax) : Boolean(r.contact_phone);
    const score = Math.min(5, Math.max(1, answers.length ? Math.round(ansSum / answers.length) : r.overall || 1));
    g.n += 1;
    g.ans_sum += ansSum;
    g.ans_n += answers.length;
    g.ov_sum += r.overall || 0;
    if (r.overall >= 4) g.satisfied += 1;
    if (low) g.low += 1;
    if (low && !r.contacted) g.pending += 1;
    if (r.comment) g.comments += 1;
    if (r.overall) g.ov[r.overall <= 2 ? 0 : r.overall === 3 ? 1 : 2] += 1;
    g.spread[score - 1] += 1;
    questions.forEach((key) => {
      const v = r[key];
      if (!g.q[key]) g.q[key] = [null, 0, 0, 0, 0];
      if (v == null || v === 0) return;
      const q = g.q[key];
      q[0] = (q[0] || 0) + v;
      q[1] += 1;
      q[v <= 2 ? 2 : v === 3 ? 3 : 4] += 1;
    });
  };
  reviews.forEach((r) => {
    add(all, r);
    const day = localDay(r.created_at);
    if (!daysFrom || day >= daysFrom) {
      if (!days.has(day)) days.set(day, { ...emptyGroup(), day });
      add(days.get(day), r);
    }
    const branch = r.branch_id || null;
    if (!branches.has(branch)) branches.set(branch, { ...emptyGroup(), branch });
    add(branches.get(branch), r);
  });
  return {
    all,
    days: [...days.values()].sort((a, b) => (a.day < b.day ? -1 : 1)),
    branches: [...branches.values()],
    oldest: reviews.length ? reviews[reviews.length - 1].created_at : null,
  };
}

// The stats for one branch picked out of stats for every branch (its own group), or null.
export const branchGroup = (stats, id) => stats?.branches?.find((b) => b.branch === id) || null;

// The chart's days (Date objects, from chartDays()) with each one's totals: [{ date, g }] (g empty on a day
// without reviews).
export function dayGroups(stats, dates) {
  const byDay = new Map((stats?.days || []).map((d) => [d.day, d]));
  return dates.map((date) => ({ date, g: byDay.get(date.toLocaleDateString("en-CA")) || emptyGroup() }));
}

// Reviews per day for the last `count` days up to today (oldest first), like perDay(): a spark's bars.
export function perDayCounts(stats, count = 10, end = new Date()) {
  const byDay = new Map((stats?.days || []).map((d) => [d.day, d.n]));
  const out = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(end.getFullYear(), end.getMonth(), end.getDate() - i);
    out.push(byDay.get(d.toLocaleDateString("en-CA")) || 0);
  }
  return out;
}
