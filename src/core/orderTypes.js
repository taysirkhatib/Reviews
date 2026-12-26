// THE SHOP'S ORDER TYPES, one rating link and QR code each per branch. Whether a shop tells them apart, and what it calls
// them, is changed in super admin (Branches) and saved in site_settings as "order_types": { two, inhouse, takeaway }.
// A shop starts with its folder's orderTypes.js (tenants/<shop>/).
//
// ORDER_TYPES is one shared list that applyOrderTypes() refills in place, so read it while rendering. The keys are the
// database's (the check on order_type in supabase/schema.sql): "inhouse" and "takeaway".
import { ORDER_TYPES as FILE } from "@shop/orderTypes";

export const TYPE_MAX = 30;
const text = (value) => (typeof value === "string" ? value.trim().slice(0, TYPE_MAX) : "");

// The saved order types made safe: { two, inhouse, takeaway }; what is missing comes from `file`.
export function readOrderTypes(saved, file = FILE) {
  const named = (key, fallback) => text(saved?.[key]) || file.find((type) => type.key === key)?.label || fallback;
  return {
    two: typeof saved?.two === "boolean" ? saved.two : file.length > 1,
    inhouse: named("inhouse", "In-house"),
    takeaway: named("takeaway", "Takeaway / delivery"),
  };
}

//   key    what the link carries (?type=<key>) and the database saves
//   label  how the dashboard shows it (tag, filter, exports)
//   print  the line on the printed QR card, so staff put each card in the right place
export const ORDER_TYPES = [...FILE];

export function applyOrderTypes(saved) {
  if (!saved) return;
  const { two, inhouse, takeaway } = readOrderTypes(saved);
  const type = (key, label) => ({ key, label, print: FILE.find((t) => t.key === key && t.label === label)?.print || label.toUpperCase() });
  ORDER_TYPES.splice(0, ORDER_TYPES.length, type("inhouse", inhouse), ...(two ? [type("takeaway", takeaway)] : []));
}

// The type with this key, or null (the rating page uses this to read ?type=).
export const orderTypeOf = (key) => ORDER_TYPES.find((type) => type.key === key) || null;

// A review's type in the dashboard and exports: reviews saved without one (older QR codes) count as in-house. null when
// the shop doesn't tell them apart.
export const reviewTypeOf = (key) => (ORDER_TYPES.length > 1 ? orderTypeOf(key) || ORDER_TYPES[0] : null);
