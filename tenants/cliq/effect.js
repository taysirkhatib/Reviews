// THE SHOP'S OWN FALLING THEMES: offered first in Settings > Effects, next to the seasonal ones (src/effects/themes.js, which
// explains each setting). EFFECT goes under the shop's name; EFFECT_2 has a `name` of its own. Their pictures are in icons/;
// admins choose which of them fall, so each needs an `id`, not used in the other theme (keep ids once in use).
import cup from "./icons/cup.svg";
import knefeh from "./icons/knefeh.svg";
import spatula from "./icons/spatula.svg";
import coffeeBean from "./icons/coffee-bean.svg";
import croissant from "./icons/croissant.svg";
import cookie from "./icons/cookie.svg";
import tart from "./icons/tart.svg";
import syrup from "./icons/syrup.svg";

export const EFFECT = {
  text: "Coffee cups, knefeh and coffee beans coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "cup", src: cup, label: "Coffee cup", size: [34, 42], spin: "rock", sd: [3.4, 5] },
    { id: "knefeh", src: knefeh, label: "Knefeh", size: [32, 38], spin: "rock", sd: [3.4, 5] },
    { id: "spatula", src: spatula, label: "Spatula", size: [34, 40], spin: "rock", sd: [3.4, 5] },
    { id: "coffee-bean", src: coffeeBean, label: "Coffee bean", size: [16, 22], spin: "turn", sd: [9, 14], dur: [12, 17] },
  ],
};

export const EFFECT_2 = {
  name: "Sweet stop",
  text: "Croissants, cookies, berry tarts and drops of syrup coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "croissant", src: croissant, label: "Croissant", size: [34, 42], spin: "rock", sd: [3.4, 5] },
    { id: "cookie", src: cookie, label: "Cookie", size: [26, 32], spin: "turn", sd: [9, 14] },
    { id: "tart", src: tart, label: "Berry tart", size: [30, 36], spin: "rock", sd: [3.4, 5] },
    { id: "syrup", src: syrup, label: "Syrup", size: [13, 18], spin: "rock", sd: [3.4, 5], dur: [11, 15] },
  ],
};
