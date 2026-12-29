// THE SHOP'S OWN FALLING THEMES: offered first in Settings > Effects, next to the seasonal ones (src/effects/themes.js, which
// explains each setting). EFFECT goes under the shop's name; EFFECT_2 has a `name` of its own. Their pictures are in icons/;
// admins choose which of them fall, so each needs an `id`, not used in the other theme (keep ids once in use).
import leg from "./icons/leg.svg";
import fries from "./icons/fries.svg";
import bucket from "./icons/bucket.svg";
import tender from "./icons/tender.svg";
import crumb from "./icons/crumb.svg";
import burger from "./icons/burger.svg";
import soda from "./icons/soda.svg";
import dip from "./icons/dip.svg";

export const EFFECT = {
  text: "Chicken legs, tenders, fries and buckets coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "leg", src: leg, label: "Chicken leg", size: [36, 44], spin: "rock", sd: [3.4, 5] },
    { id: "fries", src: fries, label: "Fries", size: [32, 38], spin: "rock", sd: [3.4, 5] },
    { id: "bucket", src: bucket, label: "Bucket", size: [40, 48], spin: "rock", sd: [3.4, 5] },
    { id: "tender", src: tender, label: "Tender", size: [32, 40], spin: "rock", sd: [3.4, 5] },
  ],
};

export const EFFECT_2 = {
  name: "Crunch & crumbs",
  text: "Crispy crumbs, burgers, sodas and dips coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "crumb", src: crumb, label: "Crumb", size: [16, 26], spin: "turn", sd: [9, 14] },
    { id: "burger", src: burger, label: "Burger", size: [32, 38], spin: "rock", sd: [3.4, 5] },
    { id: "soda", src: soda, label: "Soda", size: [32, 38], spin: "rock", sd: [3.4, 5] },
    { id: "dip", src: dip, label: "Dip", size: [26, 31], spin: "rock", sd: [3.4, 5] },
  ],
};
