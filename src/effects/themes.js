// THE FALLING THEMES: what falls on the rating page for each theme, and how it moves.
// Admins pick one in Settings > Effects; src/config/settings.js (EFFECT_THEMES) says which ones they can pick.
// The pictures are in icons/ (small, so the build puts them straight into the code: no extra downloads).
//
// Per theme: name, a line about it, how long an item takes to cross the screen (dur, seconds, [min, max]),
// its side-to-side motion (sway: "s" | "m" | "l" small to large, "swing" / "swing-s" like a falling leaf), and
// `more` to show more items (small snow). Per icon: label, size in px [min, max], spin (tumble | turn | rock |
// flutter | pulse | flap | still), sd (seconds per spin), and optionally its own dur, sway, or dir "rise".
// `pick: true` (the brand's theme only) lets admins choose which of its pictures fall in Settings > Effects;
// each of its icons then needs an `id` (saved with the choice, so keep ids once in use).
import { BRAND } from "../config/brand";
import bean from "./icons/bean.svg";
import beanGold from "./icons/bean-gold.svg";
import takeawayCupBlend from "./icons/takeaway-cup-blend.svg";
import blackCup from "./icons/black-cup.svg";
import caramelFrappe from "./icons/caramel-frappe.svg";
import cinnamon from "./icons/cinnamon.svg";
import snowflake from "./icons/snowflake.svg";
import snowflakeStar from "./icons/snowflake-star.svg";
import snowSoft from "./icons/snow-soft.svg";
import snowRound from "./icons/snow-round.svg";
import snowGlint from "./icons/snow-glint.svg";
import mapleCaramel from "./icons/maple-caramel.svg";
import mapleOrange from "./icons/maple-orange.svg";
import mapleRed from "./icons/maple-red.svg";
import oakLeaf from "./icons/oak-leaf.svg";
import acorn from "./icons/acorn.svg";
import crescent from "./icons/crescent.svg";
import star from "./icons/star.svg";
import twinkle from "./icons/twinkle.svg";
import petalPink from "./icons/petal-pink.svg";
import petalPale from "./icons/petal-pale.svg";
import blossom from "./icons/blossom.svg";
import tulip from "./icons/tulip.svg";
import butterfly from "./icons/butterfly.svg";

const titleCase = (text) => String(text).toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());

export const THEMES = {
  brand: {
    name: titleCase(BRAND.name),
    text: "Coffee beans, the shop's cups, a caramel frappe and cinnamon tumbling down slowly.",
    dur: [12, 17],
    sway: ["s", "m"],
    pick: true,
    icons: [
      { id: "bean", src: bean, label: "Coffee bean", size: [17, 25], spin: "tumble", sd: [6, 11] },
      { id: "bean-gold", src: beanGold, label: "Bean with gold shine", size: [19, 27], spin: "tumble", sd: [6, 11] },
      { id: "cup", src: takeawayCupBlend, label: "Takeaway cup", size: [24, 32], spin: "rock", sd: [3, 5] },
      { id: "black-cup", src: blackCup, label: "Black cup", size: [24, 32], spin: "rock", sd: [3, 5] },
      { id: "frappe", src: caramelFrappe, label: "Caramel frappe", size: [24, 32], spin: "rock", sd: [3, 5] },
      { id: "cinnamon", src: cinnamon, label: "Cinnamon sticks", size: [24, 32], spin: "tumble", sd: [7, 12] },
    ],
  },
  winter: {
    name: "Winter",
    text: "Soft snow and a few snowflakes drifting down.",
    dur: [13, 19],
    sway: ["m", "l"],
    more: 1.5,
    icons: [
      { src: snowflake, label: "Snowflake", size: [18, 26], spin: "turn", sd: [12, 20], dur: [11, 15] },
      { src: snowflakeStar, label: "Star snowflake", size: [12, 18], spin: "turn", sd: [14, 22] },
      { src: snowSoft, label: "Soft snow", size: [9, 15], spin: "still", dur: [16, 22] },
      { src: snowRound, label: "Round snow", size: [8, 14], spin: "still", dur: [15, 21] },
      { src: snowGlint, label: "Snow with a glint", size: [14, 20], spin: "still" },
    ],
  },
  autumn: {
    name: "Autumn",
    text: "Maple and oak leaves rocking side to side as they fall, and acorns.",
    dur: [11, 16],
    sway: ["swing", "swing-s"],
    icons: [
      { src: mapleCaramel, label: "Caramel maple leaf", size: [22, 32], spin: "still" },
      { src: mapleOrange, label: "Orange maple leaf", size: [22, 32], spin: "still" },
      { src: mapleRed, label: "Red maple leaf", size: [22, 30], spin: "still" },
      { src: oakLeaf, label: "Oak leaf", size: [24, 32], spin: "still" },
      { src: acorn, label: "Acorn", size: [16, 22], spin: "tumble", sd: [4, 7], sway: ["s"], dur: [9, 13] },
    ],
  },
  ramadan: {
    name: "Ramadan & Eid",
    text: "Gold crescents and pulsing stars floating down.",
    dur: [15, 21],
    sway: ["s"],
    icons: [
      { src: crescent, label: "Crescent", size: [20, 28], spin: "rock", sd: [3.5, 5.5] },
      { src: star, label: "Star", size: [14, 21], spin: "pulse", sd: [2, 3.4] },
      { src: twinkle, label: "Small twinkle", size: [10, 15], spin: "pulse", sd: [1.6, 2.8] },
    ],
  },
  spring: {
    name: "Spring",
    text: "Petals, blossoms and tulips fluttering down; butterflies fly up.",
    dur: [10, 15],
    sway: ["m", "l"],
    icons: [
      { src: petalPink, label: "Pink petal", size: [12, 19], spin: "flutter", sd: [2.4, 4.5] },
      { src: petalPale, label: "Pale petal", size: [11, 17], spin: "flutter", sd: [2.4, 4.5] },
      { src: blossom, label: "Blossom", size: [18, 24], spin: "turn", sd: [8, 12] },
      { src: tulip, label: "Tulip", size: [22, 30], spin: "rock", sd: [3, 5] },
      { src: butterfly, label: "Butterfly", size: [20, 28], spin: "flap", sd: [0.55, 0.8], sway: ["l"], dir: "rise", dur: [11, 15] },
    ],
  },
};

export const STRENGTH_SCALE = { subtle: 0.6, normal: 1, lively: 1.6 };

// The theme as it falls: for a `pick` theme, only the pictures the admin left on (`picked`: saved ids; null,
// or none still known, = all of them). Other themes always drop all their pictures.
export function withPicked(theme, picked) {
  if (!theme?.pick || !Array.isArray(picked)) return theme;
  const icons = theme.icons.filter((icon) => picked.includes(icon.id));
  return icons.length ? { ...theme, icons } : theme;
}

// How many items are on screen at once: about 6 on a phone, 8 on a tablet, 10 on a computer at Normal.
export function itemCount(theme, strength, width, reduced = false) {
  const base = width <= 600 ? 6 : width <= 1100 ? 8 : 10;
  const count = Math.round(base * (STRENGTH_SCALE[strength] || 1) * (THEMES[theme]?.more || 1));
  return reduced ? Math.max(3, Math.round(count * 0.5)) : count;
}
