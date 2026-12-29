// THE SHOP'S OWN FALLING THEMES: offered first in Settings > Effects, next to the seasonal ones (src/effects/themes.js, which
// explains each setting). EFFECT goes under the shop's name; EFFECT_2 has a `name` of its own. Their pictures are in icons/;
// admins choose which of them fall, so each needs an `id`, not used in the other theme (keep ids once in use).
import beanRed from "./icons/bean-red.svg";
import beanBlue from "./icons/bean-blue.svg";
import tilePetals from "./icons/tile-petals.svg";
import tileStar from "./icons/tile-star.svg";
import tileQuarter from "./icons/tile-quarter.svg";
import tileMoon from "./icons/tile-moon.svg";
import pot from "./icons/pot.svg";
import moka from "./icons/moka.svg";
import cup from "./icons/cup.svg";
import sprig from "./icons/sprig.svg";
import sun from "./icons/sun.svg";

export const EFFECT = {
  text: "Its painted tiles and coffee beans coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "bean-red", src: beanRed, label: "Red bean", size: [22, 30], spin: "rock", sd: [3.4, 5] },
    { id: "bean-blue", src: beanBlue, label: "Blue bean", size: [22, 30], spin: "rock", sd: [3.4, 5] },
    { id: "tile-petals", src: tilePetals, label: "Petal tile", size: [22, 30], spin: "turn", sd: [9, 14] },
    { id: "tile-star", src: tileStar, label: "Star tile", size: [22, 30], spin: "turn", sd: [9, 14] },
    { id: "tile-quarter", src: tileQuarter, label: "Yellow tile", size: [22, 30], spin: "turn", sd: [9, 14] },
    { id: "tile-moon", src: tileMoon, label: "Red tile", size: [22, 30], spin: "turn", sd: [9, 14] },
  ],
};

export const EFFECT_2 = {
  name: "Coffee pots",
  text: "Coffee pots, cups, coffee branches and suns coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "pot", src: pot, label: "Coffee pot", size: [36, 42], spin: "rock", sd: [3.4, 5] },
    { id: "moka", src: moka, label: "Moka pot", size: [36, 42], spin: "rock", sd: [3.4, 5] },
    { id: "cup", src: cup, label: "Cup", size: [32, 38], spin: "rock", sd: [3.4, 5] },
    { id: "sprig", src: sprig, label: "Coffee branch", size: [26, 32], spin: "rock", sd: [3.4, 5] },
    { id: "sun", src: sun, label: "Sun", size: [26, 30], spin: "pulse", sd: [3, 5] },
  ],
};
