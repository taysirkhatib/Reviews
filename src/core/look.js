// THE SHOP'S LOOK: its six colours, the lettering of its name, the name and small line on its pages and its logo. It is
// changed in super admin (Rating page > Look) and saved in site_settings as "look". A shop starts with its folder's
// look.js (tenants/<shop>/, or tenants/_template/ for a shop without one).
//
// The rating page of a shop with its own folder is designed there: the saved colours are then only its dashboard's. The
// Dark / Light switch (`mode`, "" = as designed) shows either kind of design on its other side.
import { LOOK as FILE } from "@shop/look";
import { lightOf, mix, readable, readableOn } from "./colours";

export const LOOK_FONTS = ["Courier Prime", "Space Grotesk", "Playfair Display", "Montserrat"];
export const TITLE_MAX = 40;
export const SUBTITLE_MAX = 40;
export const COLOURS = ["page", "card", "text", "stars", "button", "onButton"];

const WHITE = "#ffffff";
const BLACK = "#000000";
const MODES = ["dark", "light"];
const line = (value, max, fallback) => (typeof value === "string" ? value.trim().slice(0, max) : fallback);

// A saved look made safe: anything missing or broken falls back to `file`, the shop's folder.
export function readLook(saved, file = FILE) {
  const look = {};
  for (const part of COLOURS) look[part] = /^#[0-9a-f]{6}$/i.test(saved?.[part]) ? saved[part].toLowerCase() : file[part];
  look.font = LOOK_FONTS.includes(saved?.font) ? saved.font : file.font;
  look.title = line(saved?.title, TITLE_MAX, file.title);
  look.subtitle = line(saved?.subtitle, SUBTITLE_MAX, file.subtitle);
  look.logo = /^https?:\/\/\S+$/.test(saved?.logo) ? saved.logo : file.logo; // (a folder's own logo stays until another is uploaded)
  look.mode = MODES.includes(saved?.mode) ? saved.mode : "";
  return look;
}

// "light" when its background is lighter than its words
export const sideOf = (look) => (lightOf(look.page) > lightOf(look.text) ? "light" : "dark");

// The other side of a look: its words become the paper, its background the ink, or back
export function turned(look) {
  const { page, card, text, stars, button, onButton } = look;
  const side = {};
  if (sideOf(look) === "light") {
    side.page = mix(text, BLACK, 0.5);
    side.card = mix(text, BLACK, 0.25);
    side.text = readableOn(card, text, WHITE, 9);
    side.stars = readableOn(stars, side.card, side.text);
  } else {
    side.card = readableOn(mix(text, WHITE, 0.35), BLACK, WHITE, 17);
    side.page = mix(side.card, page, 0.1);
    side.text = readableOn(page, side.card, BLACK, 9);
    side.stars = readableOn(stars, side.page, side.text, 3);
  }
  const lost = readable(button, side.card) < 1.5; // then it changes places with its words
  return { ...look, ...side, button: lost ? onButton : button, onButton: lost ? button : onButton };
}

// The look as guests see it. `coded`: the look.js of a shop with its own folder, or nothing
export function guestLook(look, coded) {
  const design = coded || look;
  const seen = look.mode && look.mode !== sideOf(design) ? design.other || turned(design) : design;
  return { ...look, ...Object.fromEntries(COLOURS.map((part) => [part, seen[part]])) };
}

// THE SCENE of a shop designed in its folder (SCENE in its figures.js) as it shows on `side` ("light" or "dark"). A scene with a
// card of its own is drawn for the side of the `design` only: on the other one the plain card stays, with the logo as it is in look.js.
export function sceneOn(scene, design, side) {
  if (!scene?.card || !side || side === sideOf(design)) return scene;
  const { badge, mark, script, letters, logo } = scene;
  return { badge, mark, script, letters, logo: { style: { height: logo.style.height } } };
}

// HOW A NAME IS WRITTEN. A title is the name with its small mark: "BLEND®" → ["BLEND", "®"].
export const nameParts = (title) => /^(.*?)\s*([®™]?)$/.exec(title).slice(1);
// "ar" for a name in Arabic letters: they join, so they get no space between them (styles: :lang(ar)).
export const langOf = (text) => (/[\u0600-\u06ff]/.test(text) ? "ar" : undefined);
// Its longest word (--letters) makes the letters of a long name smaller, so it fits on a phone (.brand in base.css).
export const nameProps = (name) => ({
  lang: langOf(name),
  style: { "--letters": Math.max(1, ...name.split(/\s+/).map((word) => word.length)) },
});

// The look on white paper (QR cards, the PDF report): its darkest colour for the words, its stars dark enough to read.
export function printColours(look) {
  const [dark] = COLOURS.map((part) => look[part]).sort((a, b) => lightOf(a) - lightOf(b));
  const text = readable(dark, WHITE) >= 7 ? dark : "#1c1712";
  return { text, muted: readableOn(mix(text, WHITE, 0.45), WHITE, text), accent: readableOn(look.stars, WHITE, text) };
}
