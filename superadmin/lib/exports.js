// FILES TO DOWNLOAD, for full control only: reviews, customers, payments, the log, or everything of one shop. The database adds
// a line to the log for each (who took what, and when). Each answers what went wrong, or nothing.
import { csvOf, saveFile } from "../../src/core/files";
import { pickOf } from "../../src/core/orderTypes";
import { usernameOf } from "../../src/core/usernames";
import { call } from "./api";
import { METHODS, PERIODS, SEGMENTS, STATES } from "./choices";
import { dayOf, today, ZONE } from "./days";
import { amountDue, branchName, monthlyOf, openBranches, ownerLogin, roleName, stateOf } from "./shops";
import { readSettings } from "./start";
import { plural } from "./text";
import { zip } from "../../src/core/zip";

const MANY = 1000; // rows the database gives at a time
const saveCsv = (name, rows) => saveFile(`${name}-${today()}.csv`, new Blob([csvOf(rows)], { type: "text/csv" }));
// "2026-12-24 11:05", as the clock in the shop says
const clockIn = (zone) => {
  const format = new Intl.DateTimeFormat("sv-SE", { timeZone: zone, dateStyle: "short", timeStyle: "short" });
  return (moment) => (moment ? format.format(new Date(moment)) : "");
};

// ── reviews ──
async function readReviews(shop, { from = null, to = null, branch = null, why }) {
  const all = [];
  for (;;) {
    const last = all.at(-1);
    const { data, error } = await call("superadmin_review_rows", { shop: shop.id, from_day: from, to_day: to, branch, after_at: last?.created_at ?? null, after_id: last?.id ?? null, why });
    if (error) return { error };
    all.push(...data);
    if (data.length < MANY) return { data: all };
  }
}
function reviewRows(shop, settings, reviews) {
  const { questions, fields, order_types: kinds } = settings;
  const time = clockIn(shop.zone);
  const columns = [
    ["Date", (r) => time(r.created_at)],
    ["Branch", (r) => branchName(shop, r.branch_id)],
    ["Overall", (r) => r.overall],
    ...questions.map((q) => [q.label, (r) => r[q.key]]),
    ["What was wrong", (r) => questions.filter((q) => r.reasons?.[q.key]).map((q) => `${q.short || q.label}: ${r.reasons[q.key]}`).join(", ")],
    ["Comment", (r) => r.comment],
    ["Order", (r) => r.order_details],
    ...fields.filter((f) => f.custom).map((f) => [f.label, (r) => r.answers?.[f.key]]),
    ["QR code", (r) => pickOf(r.order_type)?.label || kinds[r.order_type]],
    ...(reviews.some((r) => r.table_name) ? [["Table", (r) => r.table_name]] : []),
    ["Name", (r) => r.contact_name],
    ["Phone", (r) => r.contact_phone],
    ["Called back", (r) => (r.contacted ? "yes" : "")],
  ];
  return [columns.map(([name]) => name), ...reviews.map((r) => columns.map(([, of]) => of(r)))];
}
// `why`: what the log says, "Exported …"
export async function exportReviews(shop, settings, range) {
  const { data, error } = await readReviews(shop, range);
  if (error) return error;
  saveCsv(`${shop.slug}-reviews`, reviewRows(shop, settings, data));
}

// ── customers ──
async function readCustomers(shop) {
  const all = [];
  for (;;) {
    const { data, error } = await call("superadmin_customers", { filters: { shop: shop.id }, sort: "name", skip: all.length, take: MANY });
    if (error) return { error };
    all.push(...data.rows);
    if (data.rows.length < MANY) return { data: all };
  }
}
const customerRows = (shop, list) => {
  const time = clockIn(shop.zone);
  return [
    ["Name", "Phone", "Branch", "Visits", "Average", "Last visit", "Segment"],
    ...list.map((c) => [c.name, c.phone, branchName(shop, c.branch), c.visits, c.average.toFixed(1), time(c.last), SEGMENTS[c.segment][0]]),
  ];
};
export async function exportCustomers(shop) {
  const { data, error } = await readCustomers(shop);
  if (error) return error;
  const { error: refused } = await call("superadmin_exported", { what: "customers", shop: shop.id, more: `${plural(data.length, "customer")} with phone numbers` });
  if (refused) return refused;
  saveCsv(`${shop.slug}-customers`, customerRows(shop, data));
}

// ── payments ──
const paymentRows = (payments, shops) => [
  ["Paid on", "Shop", "Amount", "How", "Paid until", "Note"],
  ...payments.map((p) => [p.on, shops.find((s) => s.id === p.shop)?.name || p.name, p.amount, METHODS[p.method], p.until, p.note]),
];
export async function exportPayments(payments, shops) {
  const { error } = await call("superadmin_exported", { what: "the payments" });
  if (error) return error;
  saveCsv("rately-payments", paymentRows(payments, shops));
}
export async function exportSubscriptions(shops) {
  const { error } = await call("superadmin_exported", { what: "the subscriptions" });
  if (error) return error;
  saveCsv("rately-subscriptions", [
    ["Shop", "Address", "Owner", "Owner's login", "WhatsApp", "Status", "Open branches", "Price a branch", "Paid", "Amount", "A month", "Paid until"],
    ...shops.map((s) => [s.name, s.slug, s.owner, ownerLogin(s), s.phone, STATES[stateOf(s)], openBranches(s), s.price, PERIODS[s.period], amountDue(s), Math.round(monthlyOf(s) * 100) / 100, s.until]),
  ]);
}

// ── the log: what the filters on the page show, the newest 5,000 ──
export async function exportLog(filters) {
  const { data, error } = await call("superadmin_log", { filters, zone: ZONE, from_day: null, to_day: null, take: 5000 });
  if (error) return error;
  const { error: refused } = await call("superadmin_exported", { what: "the activity log" });
  if (refused) return refused;
  const time = clockIn(ZONE);
  saveCsv("rately-activity", [["Time", "Who", "What", "More", "Shop", "From"], ...data.map((e) => [time(e.at), usernameOf(e.name), e.what, usernameOf(e.more), e.shop_name, e.from])]);
}

// ── everything one shop owns, in one ZIP file ──
export async function exportShop(shop) {
  const [settings, reviews, customers, payments] = await Promise.all([
    call("superadmin_shop", { shop: shop.id }),
    readReviews(shop, { why: "all its data" }),
    readCustomers(shop),
    call("superadmin_payments"),
  ]);
  const error = settings.error || reviews.error || customers.error || payments.error;
  if (error) return error;
  const time = clockIn(shop.zone);
  const file = (name, rows) => [`${name}.csv`, csvOf(rows)];
  const files = [
    file("reviews", reviewRows(shop, readSettings(shop.slug, settings.data.settings), reviews.data)),
    file("customers", customerRows(shop, customers.data)),
    file("branches", [["Branch", "Link name", "Open", "Reviews", "Average"], ...shop.branches.map((b) => [b.name, b.code, b.open ? "yes" : "no", b.n, b.avg?.toFixed(1)])]),
    file("logins", [["Username", "Role", "Branch", "Last sign-in"], ...shop.logins.map((l) => [usernameOf(l.email), roleName(l), l.branch ? branchName(shop, l.branch) : "", time(l.seen)])]),
    file("payments", paymentRows(payments.data.filter((p) => p.shop === shop.id), [shop])),
    ["settings.json", JSON.stringify({ shop: { address: shop.slug, since: dayOf(shop.since), ...settings.data.details, price: settings.data.price, period: settings.data.period }, settings: settings.data.settings }, null, 2)],
  ];
  saveFile(`${shop.slug}-${today()}.zip`, zip(files));
}
