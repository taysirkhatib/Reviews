// A SHOP'S AI REPORTS: which ones a time has, and who opens them at the shop
import { usernameOf } from "../../src/core/usernames";
import { openBranches, ownersOf, roleName } from "./shops";
import { addMonths, at, monthName, monthOf, shift, show, DAY_MONTH, today } from "./days";

export const KINDS = { weekly: "Weekly", monthly: "Monthly" };

// the last full week (from Monday) or month, first and last day (the same as ai_report_stats in 002_ai_reports_shops.sql)
export function lastPeriod(kind) {
  const now = today();
  if (kind === "monthly") {
    const from = addMonths(`${monthOf(now)}-01`, -1);
    return [from, shift(`${monthOf(now)}-01`, -1)];
  }
  const monday = shift(now, -((at(now).getDay() + 6) % 7));
  return [shift(monday, -7), shift(monday, -1)];
}
export const periodText = (kind, from, to) => (kind === "monthly" ? monthName(monthOf(from)) : `${show(from, DAY_MONTH)} to ${show(to)}`);

// "Rana (owner)", "hamra (branch manager)", or "" when no login opens it: the report of the whole shop is for its owner, a
// branch's for its manager; with one branch the owner reads them all. A custom login with the page AI reports reads the same
// as an owner (every branch) or a manager. (The database's rule: "shop staff read ai reports" in 005_superadmin_shops.sql)
export function readerOf(shop, branch) {
  const all = !branch || openBranches(shop) < 2;
  const others = shop.logins.filter((l) => l.role !== "owner" && (l.role === "branch" || l.pages?.includes("ai")) && (l.branch ? l.branch === branch : all));
  return [
    ...(all && ownersOf(shop).length ? [`${shop.owner} (owner)`] : []),
    ...others.map((l) => `${usernameOf(l.email)} (${l.role === "branch" ? "branch manager" : roleName(l)})`),
  ].join(", ");
}
export const noReader = (branch) => `No ${branch ? "manager" : "owner"}'s login yet`;
