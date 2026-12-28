// THE SHOP'S OWN FALLING THEMES: offered first in Settings > Effects, next to the seasonal ones (src/effects/themes.js, which
// explains each setting). EFFECT goes under the shop's name; EFFECT_2 has a `name` of its own. Their pictures are in icons/;
// admins choose which of them fall, so each needs an `id`, not used in the other theme (keep ids once in use).
import pizza from "./icons/pizza.svg";
import farfalle from "./icons/farfalle.svg";
import penne from "./icons/penne.svg";
import fusilli from "./icons/fusilli.svg";
import shrimp from "./icons/shrimp.svg";
import tomato from "./icons/tomato.svg";
import basil from "./icons/basil.svg";
import mushroom from "./icons/mushroom.svg";
import oliveRing from "./icons/olive-ring.svg";
import redPepper from "./icons/red-pepper.svg";
import cheese from "./icons/cheese.svg";

export const EFFECT = {
  text: "Pizza slices, pasta and shrimps coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "pizza", src: pizza, label: "Pizza slice", size: [34, 42], spin: "rock", sd: [3.6, 5.4] },
    { id: "farfalle", src: farfalle, label: "Farfalle", size: [26, 32], spin: "rock", sd: [3.2, 4.8] },
    { id: "penne", src: penne, label: "Penne", size: [26, 32], spin: "turn", sd: [9, 14] },
    { id: "shrimp", src: shrimp, label: "Shrimp", size: [28, 34], spin: "rock", sd: [3.4, 5] },
    { id: "fusilli", src: fusilli, label: "Fusilli", size: [28, 34], spin: "turn", sd: [9, 14] },
  ],
};

export const EFFECT_2 = {
  name: "Fresh toppings",
  text: "Tomatoes, basil, olives, mushrooms, peppers and cheese coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "tomato", src: tomato, label: "Tomato", size: [26, 32], spin: "turn", sd: [9, 14] },
    { id: "basil", src: basil, label: "Basil", size: [28, 34], spin: "rock", sd: [3, 4.6] },
    { id: "olive", src: oliveRing, label: "Olive", size: [18, 23], spin: "turn", sd: [9, 14] },
    { id: "mushroom", src: mushroom, label: "Mushroom", size: [28, 34], spin: "rock", sd: [3.4, 5] },
    { id: "red-pepper", src: redPepper, label: "Red pepper", size: [26, 32], spin: "turn", sd: [9, 14] },
    { id: "cheese", src: cheese, label: "Cheese", size: [20, 26], spin: "turn", sd: [9, 14] },
  ],
};
