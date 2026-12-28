// ORDER TYPES as the shop starts (super admin > Branches changes them: src/core/orderTypes.js): each branch has one rating
// link and QR code per type, so the dashboard can tell where a review came from. The rating page looks the same for every type; only the saved review differs
// (the order_type column). A QR code made before types existed (no ?type= in its link) still works: its
// reviews are saved with no type, and the dashboard counts them as in-house (reviewTypeOf).
//
//   key    what the link carries (?type=<key>) and the database saves. Never change it for an existing type.
//   label  how the dashboard shows it (tag, filter, exports)
//   print  the line on the printed QR card, so staff put each card in the right place
//
// The keys are the database's: inhouse and takeaway (the check on order_type in migrations/005). The takeaway code first asks
// "Takeaway or delivery?", unless super admin switched that off. A shop
// with a single kind of order lists only that one.
export const ORDER_TYPES = [
  { key: "inhouse", label: "In-house", print: "IN-HOUSE ORDERS" },
  { key: "takeaway", label: "Takeaway / delivery", print: "TAKEAWAY & DELIVERY" },
];
