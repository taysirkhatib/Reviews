import { BRAND } from "../../config/brand";
import { QUESTIONS } from "../../config/questions";

const COLUMNS = [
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
export function exportCsv(reviews, suffix = "") {
  const lines = [
    COLUMNS.join(","),
    ...reviews.map((review) => COLUMNS.map((column) => toCell(review[column])).join(",")),
  ];
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv" }));
  link.download = `${BRAND.id}-reviews${suffix ? `-${suffix}` : ""}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
