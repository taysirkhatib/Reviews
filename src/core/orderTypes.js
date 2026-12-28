// THE SHOP'S ORDER TYPES, one rating link and QR code each per branch. Whether a shop tells them apart, what it calls them,
// and whether the second code asks "Takeaway or delivery?" first, is changed in super admin (Branches) and saved in
// site_settings as "order_types": { two, inhouse, takeaway, ask }. A shop starts with its folder's orderTypes.js.
//
// ORDER_TYPES and ASK are shared objects that applyOrderTypes() refills in place, so read them while rendering. The keys are
// the database's (the check on order_type in supabase/migrations/005_superadmin_shops.sql).
import { ORDER_TYPES as FILE } from "@shop/orderTypes";

export const TYPE_MAX = 30;
const text = (value) => (typeof value === "string" ? value.trim().slice(0, TYPE_MAX) : "");

// The saved order types made safe: { two, inhouse, takeaway, ask }; what is missing comes from `file`.
export function readOrderTypes(saved, file = FILE) {
  const named = (key, fallback) => text(saved?.[key]) || file.find((type) => type.key === key)?.label || fallback;
  return {
    two: typeof saved?.two === "boolean" ? saved.two : file.length > 1,
    inhouse: named("inhouse", "In-house"),
    takeaway: named("takeaway", "Takeaway / delivery"),
    ask: saved?.ask !== false,
  };
}

// The two QR codes:
//   key    what the link carries (?type=<key>) and the database saves
//   label  how the dashboard shows it (tag, filter, exports)
//   print  the line on the printed QR card, so staff put each card in the right place
export const ORDER_TYPES = [...FILE];

// What a guest of the takeaway / delivery code picks before the rating page (customer/components/HowBox.jsx). It is saved
// instead of "takeaway", which stays on the ratings nobody was asked for. The same words as in migrations/002 and 003.
export const PICKS = [
  { key: "pickup", label: "Takeaway" },
  { key: "delivery", label: "Delivery" },
];
export const ASK = { on: FILE.length > 1 };

export function applyOrderTypes(saved) {
  if (!saved) return;
  const { two, inhouse, takeaway, ask } = readOrderTypes(saved);
  const type = (key, label) => ({ key, label, print: FILE.find((t) => t.key === key && t.label === label)?.print || label.toUpperCase() });
  ORDER_TYPES.splice(0, ORDER_TYPES.length, type("inhouse", inhouse), ...(two ? [type("takeaway", takeaway)] : []));
  ASK.on = two && ask;
}

// The type with this key, or null (the rating page uses this to read ?type=).
export const orderTypeOf = (key) => ORDER_TYPES.find((type) => type.key === key) || null;
export const pickOf = (key) => PICKS.find((pick) => pick.key === key) || null;

// A review's type in the dashboard and exports: reviews saved without one (older QR codes) count as in-house. null when
// the shop doesn't tell them apart.
export const reviewTypeOf = (key) => (ORDER_TYPES.length > 1 ? orderTypeOf(key) || pickOf(key) || ORDER_TYPES[0] : null);

// The dashboard's filter. `counts`: { key: reviews } → [{ key, label, n }]. The takeaway / delivery code counts all of its
// ratings, and what the guests picked follows it.
export function typeChoices(counts) {
  if (ORDER_TYPES.length < 2) return [];
  const picks = PICKS.map((pick) => ({ ...pick, n: counts[pick.key] || 0 }));
  const picked = picks[0].n + picks[1].n;
  return [
    ...ORDER_TYPES.map(({ key, label }) => ({ key, label, n: (counts[key] || 0) + (key === "takeaway" ? picked : 0) })),
    ...(ASK.on || picked ? picks : []),
  ];
}
