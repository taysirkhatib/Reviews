import { BRAND } from "../../core/brand";
import { answersOf } from "../../core/fields";
import { QUESTIONS, reasonsText } from "../../core/questions";
import { reviewTypeOf } from "../../core/orderTypes";
import { average, averageScore, formatAverage, formatDate } from "../../core/format";
import { absolutePublicUrl } from "../../core/publicUrl";

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const stars = (value) =>
  value ? `<span class="on">${"★".repeat(value)}</span><span class="off">${"★".repeat(5 - value)}</span>` : "–";

// The report's colours and fonts: the --print-* and --font-* values in tenants/<shop>/palette.css
// (the fallbacks are Blend's, in case the stylesheet isn't loaded).
function reportPalette() {
  const style = getComputedStyle(document.documentElement);
  const read = (name, fallback) => style.getPropertyValue(name).trim() || fallback;
  return {
    text: read("--print-text", "#2a2118"),
    muted: read("--print-muted", "#6f6049"),
    accent: read("--print-accent", "#8f6f3a"),
    starEmpty: read("--print-star-empty", "#ddd3c0"),
    line: read("--print-line", "#c9b994"),
    divider: read("--print-divider", "#d8ccb4"),
    row: read("--print-row", "#ebe3d2"),
    button: read("--print-button", "#f4eee2"),
    fontBody: read("--font-body", "Montserrat, Arial, sans-serif"),
    fontBrand: read("--font-brand", '"Courier Prime", "Courier New", monospace'),
  };
}

const reportStyle = (p) => `
@page{size:A4;margin:14mm}
*{box-sizing:border-box}
body{margin:0;padding:24px;font:400 11px/1.45 ${p.fontBody};color:${p.text};background:#fff}
.brand{font:700 26px ${p.fontBrand};letter-spacing:.12em}
.brand sup{font-size:9px;font-weight:400}
.brand-logo{display:block;height:40px;width:auto;max-width:240px}
.brand-sub{font-size:8px;letter-spacing:.4em;color:${p.muted};margin-top:4px}
h1{font-size:13px;letter-spacing:.2em;font-weight:600;margin:22px 0 10px}
.meta{display:flex;flex-wrap:wrap;gap:6px 22px;margin:0 0 6px;color:${p.muted}}
.meta b{color:${p.text};font-weight:600}
.summary{display:flex;flex-wrap:wrap;gap:6px 22px;padding:10px 0 12px;margin-bottom:12px;border-bottom:1px solid ${p.divider}}
table{width:100%;border-collapse:collapse}
th{font-size:8px;letter-spacing:.16em;text-transform:uppercase;color:${p.muted};text-align:left;font-weight:600;padding:6px;border-bottom:1px solid ${p.line}}
td{padding:7px 6px;border-bottom:1px solid ${p.row};vertical-align:top;white-space:nowrap}
td.cmt{white-space:normal;width:40%;overflow-wrap:anywhere}
tr{break-inside:avoid}
.on{color:${p.accent}}.off{color:${p.starEmpty}}
.bar{display:flex;justify-content:flex-end;margin-bottom:12px}
.bar button{font:600 11px ${p.fontBody};letter-spacing:.15em;padding:10px 18px;border-radius:999px;border:1px solid ${p.accent};background:${p.button};color:${p.text};cursor:pointer}
@media print{.bar{display:none}body{padding:0}}
`;

// The company header: the logo, or the name (+ mark), then the subtitle (tenants/<shop>/brand.js).
function brandHeader() {
  const name = BRAND.logo
    ? `<img class="brand-logo" src="${escapeHtml(absolutePublicUrl(BRAND.logo))}" alt="${escapeHtml(BRAND.name)}">`
    : `<div class="brand">${escapeHtml(BRAND.name)}${BRAND.mark ? `<sup>${escapeHtml(BRAND.mark)}</sup>` : ""}</div>`;
  return name + (BRAND.subtitle ? `<div class="brand-sub">${escapeHtml(BRAND.subtitle)}</div>` : "");
}

// The Comment column: "What was wrong?" and the order (low ratings) before the comment, the guest after it.
function commentCell(review) {
  const why = reasonsText(review);
  const type = reviewTypeOf(review.order_type);
  const parts = [
    why && `<b>${escapeHtml(why)}</b>`,
    review.order_details && `Order: ${escapeHtml(review.order_details)}`,
    type && `<i>${escapeHtml(type.label)}</i>`,
    review.table_name && `<i>${escapeHtml(review.table_name)}</i>`,
    ...answersOf(review).map(({ label, answer }) => `${escapeHtml(label)}: ${escapeHtml(answer)}`),
    review.comment && escapeHtml(review.comment),
    (review.contact_name || review.contact_phone) &&
      `Guest: ${escapeHtml([review.contact_name, review.contact_phone].filter(Boolean).join(" · "))}`,
  ].filter(Boolean);
  return parts.length ? parts.join("<br>") : "–";
}

// Opens a print-ready report of `reviews` in a new tab and starts the browser's print dialog
// (choose "Save as PDF"). `filters` is a list of [label, value] pairs shown at the top.
// reviews: the list, or a promise of it (the tab opens at once, straight from the click, or browsers block it,
// and fills in when they arrive; a promise of null closes it again).
// branchOf: branch id → name, to add a Branch column (several branches in one report); null for none.
// Returns false when the browser blocked the new tab.
export function exportPdf(reviews, filters, branchOf = null) {
  const win = window.open("", "_blank");
  if (!win) return false;
  win.document.write(`<!DOCTYPE html><meta charset="utf-8"><title>${escapeHtml(BRAND.name)} reviews</title><p style="font:14px sans-serif;padding:24px">Preparing the report…</p>`);
  Promise.resolve(reviews).then((list) => (list ? writeReport(win, list, filters, branchOf) : win.close()));
  return true;
}

function writeReport(win, reviews, filters, branchOf) {
  const today = new Date().toLocaleDateString("en-CA");
  const metrics = [["Overall", averageScore(reviews)], ...QUESTIONS.map((q) => [q.label, average(reviews, q.key)])];
  const rows = reviews
    .map(
      (review) => `<tr>
        <td>${escapeHtml(formatDate(review.created_at))}</td>
        ${branchOf ? `<td>${escapeHtml(branchOf(review.branch_id))}</td>` : ""}
        <td>${stars(review.overall)}</td>
        ${QUESTIONS.map((q) => `<td>${stars(review[q.key])}</td>`).join("")}
        <td class="cmt" dir="auto">${commentCell(review)}</td>
      </tr>`
    )
    .join("");

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(BRAND.name)} reviews ${today}</title>
${[BRAND.fonts, BRAND.nameFont].map((href) => (href ? `<link href="${escapeHtml(href)}" rel="stylesheet">` : "")).join("")}
<style>${reportStyle(reportPalette())}</style></head><body>
<div class="bar"><button type="button">SAVE AS PDF</button></div>
${brandHeader()}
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
  <thead><tr><th>Date</th>${branchOf ? "<th>Branch</th>" : ""}<th>Overall</th>${QUESTIONS.map((q) => `<th>${escapeHtml(q.label)}</th>`).join("")}<th>Comment</th></tr></thead>
  <tbody>${rows}</tbody>
</table>
</body></html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();

  // The button and the print dialog are wired up from here, not by a script inside the report: the site's
  // security policy (vite.config.js) lets no inline script run, and the new tab follows that policy too.
  const print = () => win.print();
  win.document.querySelector(".bar button").addEventListener("click", print);
  const printWhenReady = () => win.document.fonts.ready.then(() => setTimeout(print, 150));
  if (win.document.readyState === "complete") printWhenReady();
  else win.addEventListener("load", printWhenReady, { once: true });
}
