// ORDER TYPES: each branch has one rating link and QR code per type (Settings > Branches), so the dashboard can
// tell where a review came from. The rating page looks the same for every type; only the saved review differs
// (the order_type column). A QR code made before types existed (no ?type= in its link) still works: its
// reviews are saved with no type, and the dashboard counts them as in-house (reviewTypeOf).
//
//   key    what the link carries (?type=<key>) and the database saves. Never change it for an existing type.
//   label  how the dashboard shows it (tag, filter, exports)
//   print  the line on the printed QR card, so staff put each card in the right place
//
// The keys are the database's: inhouse and takeaway (the check on order_type in supabase/schema.sql). A shop
// with a single kind of order lists only that one.
export const ORDER_TYPES = [
  { key: "inhouse", label: "In-house", print: "IN-HOUSE ORDERS" },
  { key: "takeaway", label: "Takeaway / delivery", print: "TAKEAWAY & DELIVERY" },
];

// The type with this key, or null (the rating page uses this to read ?type=).
export const orderTypeOf = (key) => ORDER_TYPES.find((type) => type.key === key) || null;

// A review's type in the dashboard and exports: reviews saved without one (older QR codes) count as in-house.
export const reviewTypeOf = (key) => orderTypeOf(key) || ORDER_TYPES[0];
