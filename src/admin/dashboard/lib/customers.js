import { averageScore, phoneDigits } from "../../../core/format";
import { isLow } from "./stats";

// CUSTOMERS: the reviews that carry a phone number, turned into one contact per customer (a name alone, with
// no number, isn't a contact and is left out). The same number, however it was typed (03 123 456,
// +961 3 123 456…), is the same customer, so their visits add up; the name is the newest one they gave.

// The most frequent value in a list (ties: the newest, as lists here are newest first), or "".
function mostCommon(values) {
  const counts = new Map();
  let best = "";
  let bestCount = 0;
  values.forEach((value) => {
    const key = value.toLowerCase();
    const count = (counts.get(key) || 0) + 1;
    counts.set(key, count);
    if (count > bestCount) {
      best = value;
      bestCount = count;
    }
  });
  return best;
}

const tidy = (text) => (typeof text === "string" ? text.trim().replace(/\s+/g, " ") : "");

// reviews: newest first. Returns customers, the most recently seen first:
// { key, name, phone, visits, first, last, average, usualOrder, branchId, happy }
//   happy: their latest rating was not low (no question at or below LOW_RATING_MAX), the same rule that
//   picks the line the rate page shows under the phone box.
export function groupCustomers(reviews) {
  const groups = new Map();
  reviews.forEach((review) => {
    const phone = tidy(review.contact_phone);
    if (!phone) return;
    const key = phoneDigits(phone);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(review);
  });

  return [...groups.entries()]
    .map(([key, list]) => {
      const latest = list[0];
      return {
        key,
        name: list.map((r) => tidy(r.contact_name)).find(Boolean) || "",
        phone: tidy(latest.contact_phone),
        visits: list.length,
        first: list[list.length - 1].created_at,
        last: latest.created_at,
        average: averageScore(list),
        usualOrder: mostCommon(list.map((r) => tidy(r.order_details)).filter(Boolean)),
        branchId: mostCommon(list.map((r) => r.branch_id || "").filter(Boolean)) || null,
        happy: !isLow(latest),
      };
    })
    .sort((a, b) => new Date(b.last) - new Date(a.last));
}

// Does the customer match what was typed in the search box (name or phone, spaces in numbers ignored)?
export function matchesSearch(customer, text) {
  const query = text.trim().toLowerCase();
  if (!query) return true;
  if (customer.name.toLowerCase().includes(query)) return true;
  const digits = query.replace(/\D/g, "");
  return Boolean(digits) && customer.phone.replace(/\D/g, "").includes(digits);
}
