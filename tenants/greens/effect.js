// THE SHOP'S OWN FALLING THEMES: offered first in Settings > Effects, next to the seasonal ones (src/effects/themes.js, which
// explains each setting). EFFECT goes under the shop's name; EFFECT_2 has a `name` of its own. Their pictures are in icons/;
// admins choose which of them fall, so each needs an `id`, not used in the other theme (keep ids once in use).
import leafGreen from "./icons/leaf-green.svg";
import leafWhite from "./icons/leaf-white.svg";
import branch from "./icons/branch.svg";
import coffeeBean from "./icons/coffee-bean.svg";
import cup from "./icons/cup.svg";
import avocado from "./icons/avocado.svg";
import lemon from "./icons/lemon.svg";
import fig from "./icons/fig.svg";
import blueberry from "./icons/blueberry.svg";
import leaf from "./icons/leaf.svg";

export const EFFECT = {
  text: "Coffee branches, leaves, beans and cups coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "leaf-green", src: leafGreen, label: "Green leaf", size: [26, 34], spin: "rock", sd: [3.4, 5] },
    { id: "leaf-white", src: leafWhite, label: "White leaf", size: [24, 30], spin: "rock", sd: [3.4, 5] },
    { id: "branch", src: branch, label: "Coffee branch", size: [28, 34], spin: "rock", sd: [3.4, 5] },
    { id: "coffee-bean", src: coffeeBean, label: "Coffee bean", size: [17, 21], spin: "turn", sd: [9, 14] },
    { id: "cup", src: cup, label: "Coffee cup", size: [36, 42], spin: "rock", sd: [3.4, 5] },
  ],
};

export const EFFECT_2 = {
  name: "Fresh bowl",
  text: "Avocados, lemons, figs, blueberries and leaves coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "avocado", src: avocado, label: "Avocado", size: [32, 38], spin: "rock", sd: [3.4, 5] },
    { id: "lemon", src: lemon, label: "Lemon", size: [27, 32], spin: "turn", sd: [13, 19] },
    { id: "fig", src: fig, label: "Fig", size: [28, 34], spin: "rock", sd: [3.4, 5] },
    { id: "blueberry", src: blueberry, label: "Blueberry", size: [17, 22], spin: "rock", sd: [3.4, 5] },
    { id: "leaf", src: leaf, label: "Leaf", size: [24, 30], spin: "rock", sd: [3.4, 5] },
  ],
};
