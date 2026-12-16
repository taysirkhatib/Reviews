import qrcode from "qrcode-generator";
import { BRAND } from "../../../config/brand";
import { publicUrl } from "../../../core/publicUrl";

// QR CODES for the branches' review links: drawn on screen (QrCode.jsx) and downloaded as a print-ready PNG.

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

const css = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

function loadImage(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

// Downloads a print-ready card: company name (or logo), the QR code, the branch name and "Scan to rate".
// kind: a line under the name (the order type of a rating QR code); caption: what scanning does.
export async function downloadQrCard({ link, branchName, fileName, kind = "", caption = "SCAN TO RATE YOUR VISIT" }) {
  await document.fonts?.ready;
  const W = 1200;
  const H = 1600;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const text = css("--print-text", "#2a2118");
  const muted = css("--print-muted", "#6f6049");
  const accent = css("--print-accent", "#8f6f3a");
  const fontBody = css("--font-body", "Arial, sans-serif");
  const fontBrand = css("--font-brand", "Courier New, monospace");

  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const spaced = (value, em) => {
    if ("letterSpacing" in ctx) ctx.letterSpacing = `${em}px`;
    return value;
  };

  // header
  const logo = BRAND.logo ? await loadImage(publicUrl(BRAND.logo)) : null;
  let y = 150;
  if (logo) {
    const ratio = logo.width / logo.height || 1;
    const h = Math.min(110, 700 / ratio);
    ctx.drawImage(logo, (W - h * ratio) / 2, y - 95, h * ratio, h);
    y += 40;
  } else {
    ctx.fillStyle = text;
    ctx.font = `700 96px ${fontBrand}`;
    ctx.fillText(spaced(BRAND.name, 14), W / 2, y);
  }
  if (BRAND.subtitle) {
    ctx.fillStyle = muted;
    ctx.font = `500 26px ${fontBody}`;
    ctx.fillText(spaced(BRAND.subtitle.toUpperCase(), 11), W / 2, y + 58);
  }

  // the code
  const grid = qrGrid(link);
  const box = 820;
  const cell = box / (grid.size + 8);
  const left = (W - box) / 2;
  const top = 255;
  ctx.fillStyle = "#000";
  for (let row = 0; row < grid.size; row++) {
    for (let col = 0; col < grid.size; col++) {
      if (grid.isDark(row, col)) {
        ctx.fillRect(left + (col + 4) * cell, top + (row + 4) * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }

  // footer
  let line = top + box + 120;
  if (branchName) {
    ctx.fillStyle = text;
    ctx.font = `600 58px ${fontBody}`;
    ctx.fillText(spaced(branchName, 2), W / 2, line);
    line += 62;
  }
  if (kind) {
    ctx.fillStyle = text;
    ctx.font = `700 34px ${fontBody}`;
    ctx.fillText(spaced(kind, 6), W / 2, line);
    line += 58;
  } else {
    line += 3;
  }
  ctx.fillStyle = accent;
  ctx.font = `500 30px ${fontBody}`;
  ctx.fillText(spaced(caption, 8), W / 2, line);
  ctx.fillStyle = muted;
  ctx.font = `400 22px ${fontBody}`;
  ctx.fillText(spaced(link.replace(/^https?:\/\//, ""), 1), W / 2, H - 60);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(blob);
  anchor.download = fileName;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
}
