// THE SHOP'S OWN FALLING THEMES: offered first in Settings > Effects, next to the seasonal ones (src/effects/themes.js,
// which explains each setting). EFFECT goes under the shop's name; EFFECT_2, a second one, has a `name` of its own.
// Their pictures are in icons/; admins choose which of them fall, so each needs an `id`, not used in the other theme
// (saved with the choice: keep ids once in use). A shop without one exports null.
import bean from "./icons/bean.svg";
import beanGold from "./icons/bean-gold.svg";
import takeawayCupBlend from "./icons/takeaway-cup-blend.svg";
import blackCup from "./icons/black-cup.svg";
import caramelFrappe from "./icons/caramel-frappe.svg";
import cinnamon from "./icons/cinnamon.svg";
import drawnUmbrella from "./icons/drawn-umbrella.svg";
import drawnCup from "./icons/drawn-cup.svg";
import drawnBean from "./icons/drawn-bean.svg";
import drawnCookie from "./icons/drawn-cookie.svg";
import drawnCroissant from "./icons/drawn-croissant.svg";

export const EFFECT = {
  text: "Coffee beans, the shop's cups, a caramel frappe and cinnamon tumbling down slowly.",
  dur: [12, 17],
  sway: ["s", "m"],
  icons: [
    { id: "bean", src: bean, label: "Coffee bean", size: [17, 25], spin: "tumble", sd: [6, 11] },
    { id: "bean-gold", src: beanGold, label: "Bean with gold shine", size: [19, 27], spin: "tumble", sd: [6, 11] },
    { id: "cup", src: takeawayCupBlend, label: "Takeaway cup", size: [24, 32], spin: "rock", sd: [3, 5] },
    { id: "black-cup", src: blackCup, label: "Black cup", size: [24, 32], spin: "rock", sd: [3, 5] },
    { id: "frappe", src: caramelFrappe, label: "Caramel frappe", size: [24, 32], spin: "rock", sd: [3, 5] },
    { id: "cinnamon", src: cinnamon, label: "Cinnamon sticks", size: [24, 32], spin: "tumble", sd: [7, 12] },
  ],
};

// drawn like the figures on the questions (figures.js), and smaller than them
export const EFFECT_2 = {
  name: "Black & white",
  text: "Drawn umbrellas, cups, coffee beans, cookies and croissants coming down slowly.",
  dur: [12, 17],
  sway: ["s", "m"],
  icons: [
    { id: "drawn-umbrella", src: drawnUmbrella, label: "Umbrella", size: [23, 27], spin: "rock", sd: [3.8, 5.8] },
    { id: "drawn-cup", src: drawnCup, label: "Black cup", size: [20, 24], spin: "rock", sd: [3.4, 5.2] },
    { id: "drawn-bean", src: drawnBean, label: "Coffee bean", size: [14, 18], spin: "turn", sd: [8, 13] },
    { id: "drawn-cookie", src: drawnCookie, label: "Cookie", size: [17, 21], spin: "turn", sd: [9, 14] },
    { id: "drawn-croissant", src: drawnCroissant, label: "Croissant", size: [21, 24], spin: "rock", sd: [3.6, 5.2] },
  ],
};
