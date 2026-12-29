// THE SHOP'S OWN FALLING THEMES: offered first in Settings > Effects, next to the seasonal ones (src/effects/themes.js, which
// explains each setting). EFFECT goes under the shop's name; EFFECT_2 has a `name` of its own. Their pictures are in icons/;
// admins choose which of them fall, so each needs an `id`, not used in the other theme (keep ids once in use).
import wing from "./icons/wing.svg";
import fries from "./icons/fries.svg";
import tender from "./icons/tender.svg";
import dip from "./icons/dip.svg";
import wrap from "./icons/wrap.svg";
import burger from "./icons/burger.svg";
import soda from "./icons/soda.svg";
import pinkDip from "./icons/pink-dip.svg";

export const EFFECT = {
  text: "Wings, tenders, fries and dips coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "wing", src: wing, label: "Wing", size: [34, 42], spin: "rock", sd: [3.4, 5] },
    { id: "fries", src: fries, label: "Fries", size: [32, 38], spin: "rock", sd: [3.4, 5] },
    { id: "tender", src: tender, label: "Tender", size: [32, 40], spin: "rock", sd: [3.4, 5] },
    { id: "dip", src: dip, label: "Yellow dip", size: [26, 31], spin: "rock", sd: [3.4, 5] },
  ],
};

export const EFFECT_2 = {
  name: "Wraps & burgers",
  text: "Wraps, burgers, sodas and dips coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "wrap", src: wrap, label: "Wrap", size: [36, 44], spin: "rock", sd: [3.4, 5] },
    { id: "burger", src: burger, label: "Burger", size: [32, 38], spin: "rock", sd: [3.4, 5] },
    { id: "soda", src: soda, label: "Soda", size: [32, 38], spin: "rock", sd: [3.4, 5] },
    { id: "pink-dip", src: pinkDip, label: "Pink dip", size: [26, 30], spin: "rock", sd: [3.4, 5] },
  ],
};
