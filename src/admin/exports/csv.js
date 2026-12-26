import { BRAND } from "../../core/brand";
import { QUESTIONS, reasonsText } from "../../core/questions";
import { ORDER_TYPES, reviewTypeOf } from "../../core/orderTypes";
import { customFields } from "../../core/fields";
import { TABLES } from "../../core/tables";
import { saveFile, toCell } from "../../core/files";

// (a function: the questions' order can change in Settings while the page is open)
const columnsOf = () => [
  "created_at",
  "overall",
  ...QUESTIONS.map((q) => q.key),
  "comment",
  "what_was_wrong",
  "order_details",
  ...(ORDER_TYPES.length > 1 ? ["order_type"] : []),
  ...(TABLES.on ? ["table_name"] : []),
  ...customFields().map((f) => `box:${f.key}`), // the boxes added in Settings > Questions
  "contact_name",
  "contact_phone",
  "contacted",
];

// Downloads `reviews` as a CSV file. `suffix` is added to the file name: blend-reviews-<suffix>.csv
// branchOf: branch id → name, to add a "branch" column (several branches in one file); null for none.
export function exportCsv(reviews, suffix = "", branchOf = null) {
  const base = columnsOf();
  const columns = branchOf ? ["created_at", "branch", ...base.slice(1)] : base;
  const head = (column) =>
    column.startsWith("box:") ? customFields().find((f) => `box:${f.key}` === column)?.label || column : column;
  const value = (review, column) =>
    column === "branch" ? branchOf(review.branch_id) : column === "what_was_wrong"
        ? reasonsText(review)
        : column === "order_type"
          ? reviewTypeOf(review.order_type).label
          : column.startsWith("box:")
            ? review.answers?.[column.slice(4)]
            : review[column];
  const lines = [
    columns.map((column) => (column.startsWith("box:") ? toCell(head(column)) : column)).join(","),
    ...reviews.map((review) => columns.map((column) => toCell(value(review, column))).join(",")),
  ];
  saveFile(`${BRAND.id}-reviews${suffix ? `-${suffix}` : ""}.csv`, new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv" }));
}

// Downloads the Customers tab's contacts (supabase/dashboard.sql dashboard_customers) as a CSV file: blend-customers-<suffix>.csv
// branchOf: branch id → name, to add a "branch" column; null for none.
export function exportCustomersCsv(customers, suffix = "", branchOf = null) {
  const columns = ["name", "phone", "visits", "first_seen", "last_seen", "average", "usual_order", ...(branchOf ? ["branch"] : []), "last_rating"];
  const day = (iso) => String(iso).slice(0, 10);
  const row = (c) => [
    c.name,
    c.phone,
    c.visits,
    day(c.first),
    day(c.last),
    c.average.toFixed(1),
    c.usualOrder,
    ...(branchOf ? [c.branchId ? branchOf(c.branchId) : ""] : []),
    c.happy ? "happy" : "unhappy",
  ];
  const lines = [columns.join(","), ...customers.map((c) => row(c).map(toCell).join(","))];
  saveFile(`${BRAND.id}-customers${suffix ? `-${suffix}` : ""}.csv`, new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv" }));
}
