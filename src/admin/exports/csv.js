import { BRAND } from "../../config/brand";
import { QUESTIONS } from "../../core/questions";

// (a function: the questions' order can change in Settings while the page is open)
const columnsOf = () => [
  "created_at",
  "overall",
  ...QUESTIONS.map((q) => q.key),
  "comment",
  "contact_name",
  "contact_phone",
  "contacted",
];

// Quotes a value and neutralises spreadsheet formulas (=, @, or +/- followed by a letter).
function toCell(value) {
  let text = String(value ?? "");
  if (/^([=@]|[+-]\D)/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

// Downloads `reviews` as a CSV file. `suffix` is added to the file name: blend-reviews-<suffix>.csv
// branchOf: branch id → name, to add a "branch" column (several branches in one file); null for none.
export function exportCsv(reviews, suffix = "", branchOf = null) {
  const base = columnsOf();
  const columns = branchOf ? ["created_at", "branch", ...base.slice(1)] : base;
  const value = (review, column) => (column === "branch" ? branchOf(review.branch_id) : review[column]);
  const lines = [
    columns.join(","),
    ...reviews.map((review) => columns.map((column) => toCell(value(review, column))).join(",")),
  ];
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv" }));
  link.download = `${BRAND.id}-reviews${suffix ? `-${suffix}` : ""}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
