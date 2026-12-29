// No figures stand on this shop's questions (tenants/blend/figures.js is an example).
//
// THE SCENE: the terracotta label. The logo is the label of its bottles, with two tulips drawn in fine lines at the edges of the card.
// (tenants/_template/figures.js explains each line)
import mark from "./icons/mark.svg";
import reedBottle from "./icons/reed-bottle.svg";
import tulipBottom from "./icons/tulip-bottom.svg";
import tulipTop from "./icons/tulip-top.svg";

export const FIGURES = null;

export const SCENE = {
  wall: "#f2ebe1",
  card: {
    background: `url("${tulipTop}") right -102px top 14px / 242px no-repeat, url("${tulipBottom}") left -88px bottom -78px / 206px no-repeat, #fffcf7`,
    borderColor: "#e8daca",
    borderRadius: 26,
    boxShadow: "0 34px 60px -38px rgba(90, 48, 30, .45), 0 2px 8px rgba(90, 48, 30, .06)",
  },
  room: [22, 16, 24],
  pad: [62, 24, 26],
  logo: { style: { height: 142, borderRadius: 3, boxShadow: "0 16px 28px -18px rgba(140, 55, 35, .7)" } },
  say: { margin: "24px auto 22px", fontSize: 35, fontStyle: "italic", fontWeight: 600, lineHeight: 1.05, whiteSpace: "nowrap", color: "#b4513c" },
  thanks: { fontSize: 42, fontStyle: "italic", fontWeight: 600, color: "#b4513c" },
  badge: reedBottle,
  mark,
  script: "'Cormorant Garamond'",
  letters: "Jost",
};
