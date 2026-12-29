// THE SHOP'S SAVED LOOK ON THIS SITE (src/main.jsx, before the first page shows): its colours, the lettering of its name, its
// name, small line and logo, and the browser tab. What a look leaves as the shop's folder has it (tenants/<shop>/) stays the
// folder's: its finer palette.css, its font, its tab.
import { LOOK as FILE } from "@shop/look";
import { BRAND } from "./brand";
import { readable } from "./colours";
import { guestLook, nameParts, readLook, sideOf } from "./look";
import { lookCss } from "./tones";

const CODED = import.meta.env.OWN_FOLDER; // this build is a shop's own folder, not the shared _template (vite.config.js)

// each lettering: the fonts that stand in for it until it has loaded (or if it can't)
const STAND_INS = {
  "Courier Prime": '"Courier New", Courier, monospace',
  "Space Grotesk": "Arial, sans-serif",
  "Playfair Display": "Georgia, serif",
  Montserrat: "Arial, sans-serif",
};

export function applyLookSettings(saved) {
  const look = readLook(saved);
  const guest = guestLook(look, CODED && FILE);
  const head = (tag, more) => document.head.append(Object.assign(document.createElement(tag), more));

  const colours = lookCss({ look, guest, coded: CODED, css: getComputedStyle(document.documentElement) });
  if (colours) head("style", { textContent: colours });
  document.documentElement.dataset.side = sideOf(guest); // (a folder's palette.css can say more about its other side)
  BRAND.theme = sideOf(look);
  if (look.font !== FILE.font) {
    BRAND.nameFont = `https://fonts.googleapis.com/css2?family=${look.font.replace(/ /g, "+")}:wght@700&display=swap`;
    head("link", { rel: "stylesheet", href: BRAND.nameFont });
    head("style", { textContent: `:root{--font-brand:"${look.font}", ${STAND_INS[look.font]}}` });
  }
  if (saved || FILE.logo) {
    const [word, mark] = nameParts(look.title);
    Object.assign(BRAND, { word, mark, subtitle: look.subtitle, logo: look.logo });
  }

  // the tab: a shop's own folder says what it shows, until its name or logo is another one
  if (!BRAND.name || (CODED && look.title === FILE.title && look.logo === FILE.logo)) return;
  BRAND.title = `${BRAND.name} | ${BRAND.title.split(" | ").pop()}`;
  document.title = BRAND.title;
  if (FILE.logo && look.logo === FILE.logo) return; // (its favicon stays too)
  document.querySelector('link[rel="icon"]').href = look.logo || letterIcon(guest);
}

// the first letter of the name in the look's colours
function letterIcon({ page, stars, button, font }) {
  const letter = BRAND.name.match(/[\p{L}\p{N}]/u)?.[0].toUpperCase() || "?";
  const colour = readable(stars, page) < 4.5 ? button : stars;
  const family = STAND_INS[font].replace(/"/g, "'");
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="${page}"/>` +
      `<text x="32" y="46" text-anchor="middle" font-family="${family}" font-weight="700" font-size="40" fill="${colour}">${letter}</text></svg>`
  )}`;
}
