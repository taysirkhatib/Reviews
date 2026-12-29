// THE SHOP'S OWN FALLING THEMES: offered first in Settings > Effects, next to the seasonal ones (src/effects/themes.js, which
// explains each setting). EFFECT goes under the shop's name; EFFECT_2 has a `name` of its own. Their pictures are in icons/;
// admins choose which of them fall, so each needs an `id`, not used in the other theme (keep ids once in use).
import burger from "./icons/burger.svg";
import wrap from "./icons/wrap.svg";
import fries from "./icons/fries.svg";
import pickle from "./icons/pickle.svg";
import cheese from "./icons/cheese.svg";
import onion from "./icons/onion.svg";
import honey from "./icons/honey.svg";
import sesame from "./icons/sesame.svg";

export const EFFECT = {
  text: "Burgers, shawarma wraps and fries coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "burger", src: burger, label: "Burger", size: [30, 38], spin: "rock", sd: [3.4, 5] },
    { id: "wrap", src: wrap, label: "Shawarma wrap", size: [34, 42], spin: "rock", sd: [3.4, 5] },
    { id: "fries", src: fries, label: "Fries", size: [30, 38], spin: "rock", sd: [3.4, 5] },
  ],
};

export const EFFECT_2 = {
  name: "Savor the flavor",
  text: "Pickles, cheese, onions, honey and sesame coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "pickle", src: pickle, label: "Pickle", size: [24, 32], spin: "turn", sd: [9, 14] },
    { id: "cheese", src: cheese, label: "Cheese", size: [26, 32], spin: "turn", sd: [9, 14] },
    { id: "onion", src: onion, label: "Onion", size: [24, 32], spin: "turn", sd: [9, 14] },
    { id: "honey", src: honey, label: "Honey", size: [36, 42], spin: "rock", sd: [3.4, 5] },
    { id: "sesame", src: sesame, label: "Sesame", size: [11, 16], spin: "turn", sd: [9, 14], dur: [10, 14] },
  ],
};
