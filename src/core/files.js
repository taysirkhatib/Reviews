// FILES TO DOWNLOAD: the cells of a CSV file, and saving a file.

// Spreadsheet formula injection: Excel and Google Sheets run a cell that starts with = + - or @ (also after
// spaces, a tab or a line break) as a formula, and anyone can type one into a comment or a name. Such cells
// get a leading ' so they open as plain text. Plain numbers and phone numbers (+961 3 123 456) stay as they
// are: digits, spaces and brackets can't run anything.
const FORMULA_START = /^\s*[=+\-@]|^[\t\r\n]/;
const PLAIN_NUMBER = /^\s*[+-]?[\d\s().-]*\d[\d\s().-]*$/;

// Quotes a value for a CSV file.
export function toCell(value) {
  let text = String(value ?? "");
  if (FORMULA_START.test(text) && !PLAIN_NUMBER.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}
// The text of a CSV file (its first character tells Excel that it is UTF-8, so Arabic shows).
export const csvOf = (rows) => "\ufeff" + rows.map((row) => row.map(toCell).join(",")).join("\n");

export function saveFile(name, blob) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
