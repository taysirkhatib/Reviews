import qrcode from "qrcode-generator";
import { saveFile } from "./files";

// QR CODES: drawn on screen, and downloaded as a print-ready card, or as the code alone (tables). Used by the shops' own Settings and Tables
// (src/admin/shell/qr.js) and by the super admin.

// The code's grid: { size, isDark(row, col) }. "M" error correction: still scans when slightly dirty.
export function qrGrid(text) {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  return { size: qr.getModuleCount(), isDark: (row, col) => qr.isDark(row, col) };
}

// One SVG path for all dark squares, with a 4-square quiet zone around (what scanners need).
export function qrPath(grid, quiet = 4) {
  let d = "";
  for (let row = 0; row < grid.size; row++) {
    for (let col = 0; col < grid.size; col++) {
      if (grid.isDark(row, col)) d += `M${col + quiet} ${row + quiet}h1v1h-1z`;
    }
  }
  return d;
}

// The code in black on a canvas, in a square box with its quiet zone inside.
function paintQr(ctx, grid, left, top, box) {
  const cell = box / (grid.size + 8);
  ctx.fillStyle = "#000";
  for (let row = 0; row < grid.size; row++) {
    for (let col = 0; col < grid.size; col++) {
      if (grid.isDark(row, col)) {
        ctx.fillRect(left + (col + 4) * cell, top + (row + 4) * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }
}

const toPng = (canvas) => new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no picture"))), "image/png"));

// Only the code, on white (→ a PNG, as a Blob).
export function drawQr(link) {
  const grid = qrGrid(link);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.floor(1200 / (grid.size + 8)) * (grid.size + 8); // (whole pixels: sharp edges)
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.width);
  paintQr(ctx, grid, 0, 0, canvas.width);
  return toPng(canvas);
}

function loadImage(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous"; // a logo in Storage: without this the card couldn't be saved
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

// Draws a print-ready card (→ a PNG, as a Blob): company name (or logo), the QR code, the branch name and "Scan to rate".
//   brand    { name, subtitle, logo (an address, or "") }
//   colours  { text, muted, accent }, on white paper; fonts { body, brand } as CSS families
//   kind     a line under the name: the order type of a rating QR code; caption: what scanning does
export async function drawQrCard({ link, branchName, kind = "", caption = "SCAN TO RATE YOUR VISIT", brand, colours, fonts }) {
  // a font that nothing on the page used yet isn't there: ask for the letters of this card
  const letters = [[`700 96px ${fonts.brand}`, brand.name], [`600 58px ${fonts.body}`, `${branchName}${kind}${caption}`]];
  await Promise.all(letters.map(([font, text]) => document.fonts?.load(font, text))).catch(() => {});
  const W = 1200;
  const H = 1600;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const { text, muted, accent } = colours;

  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const spaced = (value, em) => {
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${em}px`;
    return value;
  };

  // header
  const logo = brand.logo ? await loadImage(brand.logo) : null;
  let y = 150;
  if (logo) {
    const ratio = logo.width / logo.height || 1;
    const h = Math.min(110, 700 / ratio);
    ctx.drawImage(logo, (W - h * ratio) / 2, y - 95, h * ratio, h);
    y += 40;
  } else {
    ctx.fillStyle = text;
    let px = 96;
    do ctx.font = `700 ${px}px ${fonts.brand}`;
    while (ctx.measureText(spaced(brand.name, 14)).width > W - 120 && (px -= 6) > 30); // a long name gets smaller letters
    ctx.fillText(brand.name, W / 2, y);
  }
  if (brand.subtitle) {
    ctx.fillStyle = muted;
    ctx.font = `500 26px ${fonts.body}`;
    ctx.fillText(spaced(brand.subtitle.toUpperCase(), 11), W / 2, y + 58);
  }

  // the code
  const box = 820;
  const top = 255;
  paintQr(ctx, qrGrid(link), (W - box) / 2, top, box);

  // footer
  let line = top + box + 120;
  if (branchName) {
    ctx.fillStyle = text;
    ctx.font = `600 58px ${fonts.body}`;
    ctx.fillText(spaced(branchName, 2), W / 2, line);
    line += 62;
  }
  if (kind) {
    ctx.fillStyle = text;
    ctx.font = `700 34px ${fonts.body}`;
    ctx.fillText(spaced(kind, 6), W / 2, line);
    line += 58;
  } else {
    line += 3;
  }
  ctx.fillStyle = accent;
  ctx.font = `500 30px ${fonts.body}`;
  ctx.fillText(spaced(caption, 8), W / 2, line);
  ctx.fillStyle = muted;
  ctx.font = `400 22px ${fonts.body}`;
  ctx.fillText(spaced(link.replace(/^https?:\/\//, ""), 1), W / 2, H - 60);

  return toPng(canvas);
}

// Downloads that card as `fileName`.
export const downloadQrCard = async ({ fileName, ...card }) => saveFile(fileName, await drawQrCard(card));
