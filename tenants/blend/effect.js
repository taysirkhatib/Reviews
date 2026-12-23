// THE SHOP'S OWN FALLING THEME: offered first in Settings > Effects, under the shop's name, next to the
// seasonal ones (src/effects/themes.js, which explains each setting). Its pictures are in icons/; admins choose
// which of them fall, so each needs an `id` (saved with the choice: keep ids once in use).
// A shop without its own theme exports null.
import bean from "./icons/bean.svg";
import beanGold from "./icons/bean-gold.svg";
import takeawayCupBlend from "./icons/takeaway-cup-blend.svg";
import blackCup from "./icons/black-cup.svg";
import caramelFrappe from "./icons/caramel-frappe.svg";
import cinnamon from "./icons/cinnamon.svg";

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
