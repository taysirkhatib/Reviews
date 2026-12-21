import { BRAND } from "../../config/brand";
import { QUESTIONS, reasonsText } from "../../core/questions";
import { reviewTypeOf } from "../../config/orderTypes";
import { customFields } from "../../core/fields";

// (a function: the questions' order can change in Settings while the page is open)
const columnsOf = () => [
  "created_at",
  "overall",
  ...QUESTIONS.map((q) => q.key),
  "comment",
  "what_was_wrong",
  "order_details",
  "order_type",
  ...customFields().map((f) => `box:${f.key}`), // the boxes added in Settings > Questions
  "contact_name",
  "contact_phone",
  "contacted",
];

// Spreadsheet formula injection: Excel and Google Sheets run a cell that starts with = + - or @ (also after
// spaces, a tab or a line break) as a formula, and anyone can type one into a comment or a name. Such cells
// get a leading ' so they open as plain text. Plain numbers and phone numbers (+961 3 123 456) stay as they
// are: digits, spaces and brackets can't run anything.
const FORMULA_START = /^\s*[=+\-@]|^[\t\r\n]/;
const PLAIN_NUMBER = /^\s*[+-]?[\d\s().-]*\d[\d\s().-]*$/;

// Quotes a value for the CSV file.
function toCell(value) {
  let text = String(value ?? "");
  if (FORMULA_START.test(text) && !PLAIN_NUMBER.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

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
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv" }));
  link.download = `${BRAND.id}-reviews${suffix ? `-${suffix}` : ""}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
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
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv" }));
  link.download = `${BRAND.id}-customers${suffix ? `-${suffix}` : ""}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
