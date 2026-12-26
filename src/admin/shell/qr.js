import { BRAND } from "../../core/brand";
import { publicUrl } from "../../core/publicUrl";
import { downloadQrCard as saveCard, drawQrCard as drawCard } from "../../core/qrCard";

// QR CODES for the review links of the branches and their tables (core/qrCard.js), in this shop's name and print colours.
export { qrGrid, qrPath } from "../../core/qrCard";

const css = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

const inOurLook = (card) => ({
  ...card,
  brand: { name: BRAND.name, subtitle: BRAND.subtitle, logo: BRAND.logo && publicUrl(BRAND.logo) },
  colours: { text: css("--print-text", "#2a2118"), muted: css("--print-muted", "#6f6049"), accent: css("--print-accent", "#8f6f3a") },
  fonts: { body: css("--font-body", "Arial, sans-serif"), brand: css("--font-brand", "Courier New, monospace") },
});

// Downloads a print-ready card: { link, branchName, fileName, kind, caption }
export const downloadQrCard = (card) => saveCard(inOurLook(card));
// The same card as a picture (a Blob), for several in one file
export const drawQrCard = (card) => drawCard(inOurLook(card));
