import { QUESTIONS } from "../../../config/questions";
import { average, averageScore, formatAverage, formatDate } from "../../../shared/lib/format";

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const stars = (value) =>
  value ? `<span class="on">${"★".repeat(value)}</span><span class="off">${"★".repeat(5 - value)}</span>` : "–";

const STYLE = `
@page{size:A4;margin:14mm}
*{box-sizing:border-box}
body{margin:0;padding:24px;font:400 11px/1.45 Montserrat,Arial,sans-serif;color:#2a2118;background:#fff}
.brand{font:700 26px "Courier Prime","Courier New",monospace;letter-spacing:.12em}
.brand sup{font-size:9px;font-weight:400}
.brand-sub{font-size:8px;letter-spacing:.4em;color:#6f6049;margin-top:4px}
h1{font-size:13px;letter-spacing:.2em;font-weight:600;margin:22px 0 10px}
.meta{display:flex;flex-wrap:wrap;gap:6px 22px;margin:0 0 6px;color:#6f6049}
.meta b{color:#2a2118;font-weight:600}
.summary{display:flex;flex-wrap:wrap;gap:6px 22px;padding:10px 0 12px;margin-bottom:12px;border-bottom:1px solid #d8ccb4}
table{width:100%;border-collapse:collapse}
th{font-size:8px;letter-spacing:.16em;text-transform:uppercase;color:#6f6049;text-align:left;font-weight:600;padding:6px;border-bottom:1px solid #c9b994}
td{padding:7px 6px;border-bottom:1px solid #ebe3d2;vertical-align:top;white-space:nowrap}
td.cmt{white-space:normal;width:40%;overflow-wrap:anywhere}
tr{break-inside:avoid}
.on{color:#8f6f3a}.off{color:#ddd3c0}
.bar{display:flex;justify-content:flex-end;margin-bottom:12px}
.bar button{font:600 11px Montserrat,Arial,sans-serif;letter-spacing:.15em;padding:10px 18px;border-radius:999px;border:1px solid #8f6f3a;background:#f4eee2;color:#2a2118;cursor:pointer}
@media print{.bar{display:none}body{padding:0}}
`;

// Opens a print-ready report of `reviews` in a new tab and starts the browser's print dialog
// (choose "Save as PDF"). `filters` is a list of [label, value] pairs shown at the top.
// Returns false when the browser blocked the new tab.
export function exportPdf(reviews, filters) {
  const win = window.open("", "_blank");
  if (!win) return false;

  const today = new Date().toLocaleDateString("en-CA");
  const metrics = [["Overall", averageScore(reviews)], ...QUESTIONS.map((q) => [q.label, average(reviews, q.key)])];
  const rows = reviews
    .map(
      (review) => `<tr>
        <td>${escapeHtml(formatDate(review.created_at))}</td>
        <td>${stars(review.overall)}</td>
        ${QUESTIONS.map((q) => `<td>${stars(review[q.key])}</td>`).join("")}
        <td class="cmt" dir="auto">${escapeHtml(review.comment || "–")}</td>
      </tr>`
    )
    .join("");

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>BLEND reviews ${today}</title>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600&family=Courier+Prime:wght@700&display=swap" rel="stylesheet">
<style>${STYLE}</style></head><body>
<div class="bar"><button onclick="print()">SAVE AS PDF</button></div>
<div class="brand">BLEND<sup>®</sup></div>
<div class="brand-sub">DRIVE-THRU COFFEE</div>
<h1>REVIEWS REPORT</h1>
<div class="meta">
  ${filters.map(([label, value]) => `<span>${escapeHtml(label)}: <b>${escapeHtml(value)}</b></span>`).join("")}
  <span>Exported: <b>${escapeHtml(formatDate(new Date().toISOString()))}</b></span>
</div>
<div class="summary">
  <span>Reviews: <b>${reviews.length}</b></span>
  ${metrics.map(([label, value]) => `<span>${escapeHtml(label)}: <b>${formatAverage(value)} / 5</b></span>`).join("")}
</div>
<table>
  <thead><tr><th>Date</th><th>Overall</th>${QUESTIONS.map((q) => `<th>${escapeHtml(q.label)}</th>`).join("")}<th>Comment</th></tr></thead>
  <tbody>${rows}</tbody>
</table>
<script>window.addEventListener("load", function () { document.fonts.ready.then(function () { setTimeout(print, 150); }); });</script>
</body></html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
