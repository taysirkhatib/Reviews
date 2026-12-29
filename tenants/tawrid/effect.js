// THE SHOP'S OWN FALLING THEMES: offered first in Settings > Effects, next to the seasonal ones (src/effects/themes.js, which
// explains each setting). EFFECT goes under the shop's name; EFFECT_2 has a `name` of its own. Their pictures are in icons/;
// admins choose which of them fall, so each needs an `id`, not used in the other theme (keep ids once in use).
import petal from "./icons/petal.svg";
import blossom from "./icons/blossom.svg";
import reed from "./icons/reed.svg";
import tulip from "./icons/tulip.svg";

// a reed diffuser, its glass in the `colour`
const bottle = (colour) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 9.5L8.2 1.8M12 9.5l.4-8.2M12 9.5l3.9-7.2" fill="none" stroke="#2E2723" stroke-width=".9" stroke-linecap="round"/>` +
      `<rect x="9.7" y="8.6" width="4.6" height="3.1" rx=".8" fill="#8A5A3B"/><rect x="5.6" y="11.3" width="12.8" height="10.9" rx="3.3" fill="${colour}"/>` +
      `<rect x="9.8" y="14.7" width="4.4" height="4.3" rx=".7" fill="#FFF8EF"/><path d="M7.6 13.6v5.6" stroke="#FFE9DC" stroke-opacity=".8" stroke-linecap="round"/></svg>`
  )}`;

export const EFFECT = {
  text: "Reed diffusers in soft colours, petals and white blossoms coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "bottle-pink", src: bottle("#e895ae"), label: "Pink bottle", size: [26, 33], spin: "rock", sd: [3.4, 5] },
    { id: "bottle-purple", src: bottle("#9b78be"), label: "Purple bottle", size: [26, 33], spin: "rock", sd: [3.4, 5] },
    { id: "bottle-green", src: bottle("#8eb07a"), label: "Green bottle", size: [26, 33], spin: "rock", sd: [3.4, 5] },
    { id: "bottle-red", src: bottle("#ce4a50"), label: "Red bottle", size: [26, 33], spin: "rock", sd: [3.4, 5] },
    { id: "petal", src: petal, label: "Petal", size: [14, 21], spin: "flutter", sd: [3.4, 5] },
    { id: "blossom", src: blossom, label: "Blossom", size: [18, 25], spin: "turn", sd: [9, 14] },
  ],
};

export const EFFECT_2 = {
  name: "Reeds & tulips",
  text: "Reeds, tulips and reed diffusers in warm colours coming down slowly.",
  dur: [14, 20],
  sway: ["s", "m"],
  icons: [
    { id: "bottle-terracotta", src: bottle("#c0563f"), label: "Terracotta bottle", size: [26, 33], spin: "rock", sd: [3.4, 5] },
    { id: "bottle-sage", src: bottle("#a9c08f"), label: "Sage bottle", size: [26, 33], spin: "rock", sd: [3.4, 5] },
    { id: "bottle-amber", src: bottle("#e39a3b"), label: "Amber bottle", size: [26, 33], spin: "rock", sd: [3.4, 5] },
    { id: "bottle-rose", src: bottle("#e3a6ab"), label: "Rose bottle", size: [26, 33], spin: "rock", sd: [3.4, 5] },
    { id: "bottle-lilac", src: bottle("#ae9ccb"), label: "Lilac bottle", size: [26, 33], spin: "rock", sd: [3.4, 5] },
    { id: "reed", src: reed, label: "Reed", size: [30, 37], spin: "rock", sd: [3.4, 5] },
    { id: "tulip", src: tulip, label: "Tulip", size: [17, 24], spin: "rock", sd: [3.4, 5] },
  ],
};
