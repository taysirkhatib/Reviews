// THE SHOP'S OWN FALLING THEMES: offered first in Settings > Effects, next to the seasonal ones (src/effects/themes.js, which
// explains each setting). EFFECT goes under the shop's name; EFFECT_2 has a `name` of its own. Their pictures are in icons/;
// admins choose which of them fall, so each needs an `id`, not used in the other theme (keep ids once in use).
import sub from "./icons/sub.svg";
import fries from "./icons/fries.svg";
import pickle from "./icons/pickle.svg";
import cheese from "./icons/cheese.svg";
import bubble from "./icons/bubble.svg";
import diver from "./icons/diver.svg";
import ship from "./icons/ship.svg";

export const EFFECT = {
  text: "Subs, fries, pickles and cheese coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "sub", src: sub, label: "Sub", size: [36, 44], spin: "rock", sd: [3.4, 5] },
    { id: "fries", src: fries, label: "Fries", size: [30, 36], spin: "rock", sd: [3.4, 5] },
    { id: "pickle", src: pickle, label: "Pickle", size: [20, 26], spin: "turn", sd: [9, 14] },
    { id: "cheese", src: cheese, label: "Cheese", size: [26, 32], spin: "rock", sd: [3.4, 5] },
  ],
};

export const EFFECT_2 = {
  name: "Bubbles & divers",
  text: "Bubbles, chef divers and little submarines coming up slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "bubble", src: bubble, label: "Bubble", size: [14, 30], spin: "pulse", sd: [3, 5], dir: "rise", dur: [9, 15] },
    { id: "diver", src: diver, label: "Chef diver", size: [32, 38], spin: "rock", sd: [3.4, 5], dir: "rise", dur: [14, 19] },
    { id: "ship", src: ship, label: "Submarine", size: [38, 46], spin: "rock", sd: [3.4, 5], dir: "rise", dur: [16, 21] },
  ],
};
