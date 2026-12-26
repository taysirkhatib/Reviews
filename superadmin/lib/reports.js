// A SHOP'S AI REPORTS: which ones a time has, and who opens them at the shop
import { branchCount, managersOf, openBranches } from "./shops";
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

// the report of the whole shop is its owner's, a branch's goes to its manager; with one branch the owner reads them all
export const readerOf = (shop, branch) => (!branch || openBranches(shop) < 2 ? shop.owner : managersOf(shop, branch)[0]?.email || "");
export function readersText(shop, branches) {
  const all = branches.map((branch) => readerOf(shop, branch));
  const readers = [...new Set(all.filter(Boolean))];
  const alone = all.filter((name) => !name).length;
  if (!readers.length) return "Nobody at the shop";
  return [...readers, ...(alone ? [`nobody for ${branchCount(alone)}`] : [])].join(", ");
}
