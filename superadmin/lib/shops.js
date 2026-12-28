// A SHOP, READ: where it stands, what it owes, its addresses and its numbers. A shop here is one of superadmin_shops()
// (supabase/migrations/006_superadmin_numbers.sql).
import { addMonths, dayOf, gap, inDays, lastDay, monthOf, shift, today } from "./days";
import { COUNTRIES, SOON_DAYS, TYPES } from "./choices";
import { isUsername, num, plural, sum } from "./text";
import { guestLook } from "../../src/core/look";
import { LOGIN_PAGES } from "../../src/core/loginPages";
import { usernameOf } from "../../src/core/usernames";
import { ownDesign, readShopKinds, readShopLook } from "./start";

export const typeName = (shop) => TYPES[shop.type]?.name || TYPES.other.name;
export const countryName = (code) => COUNTRIES.find(([c]) => c === code)?.[1] || `+${code}`;
export const branchCount = (n) => plural(n, "branch", "branches");
export const branchName = (shop, id) => shop.branches.find((b) => b.id === id)?.name || "Deleted branch";

// ── where it stands ──
export function stateOf(shop) {
  if (shop.status !== "active") return shop.status;
  if (!shop.until) return "late"; // its only payment was deleted
  const left = gap(shop.until, today());
  return left < 0 ? "late" : left <= SOON_DAYS ? "soon" : "active";
}
export const isOpen = (shop) => ["active", "suspended"].includes(shop.status); // it has pages to manage
export const isKept = (shop) => shop.status !== "deleted";
export const setupStep = (shop) => Number(shop.setup?.step) || 0;
export const inTime = (n) => (n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${num(n)} days`);
export const lateText = (shop) => (shop.until ? `${plural(gap(today(), shop.until), "day")} late` : "Not paid");

// ── money ──
export const openBranches = (shop) => shop.branches.filter((b) => b.open).length;
export const monthsOf = (shop) => (shop.period === "year" ? 12 : 1);
export const perWhat = (shop) => (shop.period === "year" ? "year" : "month");
export const amountDue = (shop) => (shop.price || 0) * openBranches(shop);
// a month's price as a year's, or back
export const turnPrice = (price, period) => (period === "year" ? price * 12 : Math.round((price / 12) * 100) / 100);
// what it brings in a month: a yearly price is spread over 12
export const monthlyOf = (shop) => (shop.status === "active" ? amountDue(shop) / monthsOf(shop) : 0);
// a payment starts where the last one ended, so late days aren't free. A suspended shop had no service: it starts again
// on the day it pays
export const paidFrom = (shop) => (!shop.until || (shop.status === "suspended" && shop.until < today()) ? today() : shop.until);
export const payUntil = (shop, times) => addMonths(paidFrom(shop), times * monthsOf(shop));
// how many months (or years) bring it up to date
export function timesDue(shop) {
  let n = 1;
  while (payUntil(shop, n) <= today()) n++;
  return n;
}
export const owed = (shop) => amountDue(shop) * timesDue(shop);

// ── money of all shops, from the payments ──
export const collectedIn = (payments, month) => sum(payments.filter((p) => monthOf(p.on) === month), (p) => p.amount);
export const lastMonths = (count, from = monthOf(today())) => Array.from({ length: count }, (_, i) => monthOf(addMonths(`${from}-01`, i - count + 1)));
export const endOf = (month) => (month === monthOf(today()) ? today() : lastDay(month));
// the monthly income on a day: the payments that cover it, a yearly one spread over 12
export function incomeOn(payments, shops, day) {
  const yearly = new Set(shops.filter((s) => s.period === "year").map((s) => s.id));
  return sum(payments, (p) => {
    const months = yearly.has(p.shop) ? 12 : 1;
    return p.until > day && addMonths(p.until, -months) <= day ? p.amount / months : 0;
  });
}
export function moneyNow(shops, payments) {
  const month = monthOf(today());
  const due = shops.filter((s) => s.status === "active" && (!s.until || gap(s.until, today()) <= 30));
  const late = due.filter((s) => stateOf(s) === "late");
  const soon = due.filter((s) => stateOf(s) !== "late");
  const got = collectedIn(payments, month);
  const wanted = got + sum(due.filter((s) => !s.until || monthOf(s.until) <= month), (s) => (stateOf(s) === "late" ? owed(s) : amountDue(s)));
  return { late, soon, got, wanted, lateSum: sum(late, owed), soonSum: sum(soon, amountDue) };
}

// ── logins ──
export const ownersOf = (shop) => shop.logins.filter((l) => l.role === "owner");
export const ownerLogin = (shop) => usernameOf(ownersOf(shop)[0]?.email);
export const managersOf = (shop, branch) => shop.logins.filter((l) => l.role === "branch" && l.branch === branch);
export const managerLogin = (shop, branch) => usernameOf(managersOf(shop, branch)[0]?.email);
export const roleName = (login) => ({ owner: "Owner", branch: "Branch manager" })[login.role] || login.title;
// the names of a custom login's pages
export const pageNames = (login) => LOGIN_PAGES.flatMap(([, pages]) => pages).filter(([key]) => login.pages.includes(key)).map(([, name]) => name);
// the usernames of a shop; but: the login that is being changed
export const usernamesOf = (shop, but) => shop.logins.filter((l) => l.id !== but).map((l) => usernameOf(l.email));
// what is wrong with a typed username, or ""
export const usernameProblem = (name, taken) => (!isUsername(name) ? "Only small letters, numbers, dots and dashes" : taken.includes(name) ? "This username is taken" : "");
// how many days ago an owner last signed in (null = never)
export function ownerSeen(shop) {
  const days = ownersOf(shop).filter((l) => l.seen).map((l) => gap(today(), dayOf(l.seen)));
  return days.length ? Math.min(...days) : null;
}
// "Today", "Yesterday", "12 days ago", "Never"
export function seenText(moment) {
  if (!moment) return "Never";
  const days = gap(today(), dayOf(moment));
  return days < 1 ? "Today" : days === 1 ? "Yesterday" : `${num(days)} days ago`;
}

// ── its look, addresses and QR codes ──
export const seenLook = (slug, look) => guestLook(look, ownDesign(slug)); // the colours its guests see
export const lookOf = (shop) => seenLook(shop.slug, readShopLook(shop.slug, shop.look || shop.setup?.look));
export const kindsOf = (shop) => readShopKinds(shop.slug, shop.kinds);
export const ROOT = import.meta.env.VITE_ROOT_DOMAIN || "rately.com";
export const hostOf = (shop) => `${shop.slug}.${ROOT}`;
export const signInUrl = (shop) => `https://${hostOf(shop)}/#/login`;
export const reviewsUrl = (shop) => `https://${hostOf(shop)}/#/reviews`;
// the QR codes of each branch: [type in the link, name]; a shop with one code has no type
export const codesOf = (kinds) => (kinds.two ? [["inhouse", kinds.inhouse], ["takeaway", kinds.takeaway]] : [["", "Every visit"]]);
export function linkOf(shop, branch, type = "") {
  const parts = [!branch.main && `branch=${branch.code}`, type && `type=${type}`].filter(Boolean);
  return `https://${hostOf(shop)}/${parts.length ? `?${parts.join("&")}` : ""}`;
}
// the address in a table's QR code: the same as in the shop's own dashboard (tableLink in src/admin/shell/links.js)
export const tableLinkOf = (shop, branch, code) => `https://${hostOf(shop)}/?branch=${branch.code}&table=${code}`;

// ── numbers ──
// the small lines: the reviews in each of the last 12 full weeks, of all these shops; and a total that grows month by month
export const weeksOf = (shops) => Array.from({ length: 12 }, (_, i) => sum(shops, (s) => s.weeks[i]));
export const runningTotal = (months, of) => months.reduce((list, m) => [...list, (list.at(-1) || 0) + of(m)], []);
export const rating = (average) => (average === null || average === undefined ? "–" : average.toFixed(1));

// The reviews of one shop, day by day: superadmin_days() as rows for `days` days ending `end` days ago, one branch or "all":
// [{ day, n, stars: [how many 1★ … 5★], low, sum, answers, overall }]
export function daysOf(list, branch, days, end = 0) {
  const from = inDays(1 - end - days);
  const rows = Array.from({ length: days }, (_, i) => ({ day: shift(from, i), n: 0, stars: [0, 0, 0, 0, 0], low: 0, sum: 0, answers: 0, overall: 0 }));
  const by = new Map(rows.map((row) => [row.day, row]));
  for (const [id, day, n, total, answers, overall, s1, s2, s3, s4, s5, low] of list) {
    const row = (branch === "all" || id === branch) && by.get(day);
    if (!row) continue;
    row.n += n;
    row.sum += total;
    row.answers += answers;
    row.overall += overall;
    row.low += low;
    [s1, s2, s3, s4, s5].forEach((count, i) => (row.stars[i] += count));
  }
  return rows;
}
export const everyDay = (list, branch) => daysOf(list, branch, list.length ? gap(today(), list[0][1]) + 1 : 1);
// the average as the owner's dashboard has it: every answer counts; a review without answers counts its overall rating
export const averageOf = ({ n, sum: total, answers, overall }) => (answers ? total / answers : n ? overall / n : null);
export function totalOf(rows) {
  const all = { n: 0, stars: [0, 0, 0, 0, 0], low: 0, sum: 0, answers: 0, overall: 0 };
  for (const row of rows) {
    for (const key of ["n", "low", "sum", "answers", "overall"]) all[key] += row[key];
    row.stars.forEach((count, i) => (all.stars[i] += count));
  }
  return { ...all, avg: averageOf(all) };
}
