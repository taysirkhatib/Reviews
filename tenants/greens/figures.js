// No figures stand on this shop's questions (tenants/blend/figures.js is an example).
//
// THE SCENE: the lit window. An arched window glows behind the white logo at the top of a dark green card.
// (tenants/_template/figures.js explains each line)
import avocado from "./icons/avocado.svg";
import logoPage from "./icons/logo-page.svg";
import mark from "./icons/mark.svg";
import wall from "./icons/wall.svg";
import window from "./icons/window.svg";

export const FIGURES = null;

export const SCENE = {
  wall: `url("${wall}") 0 0 no-repeat, radial-gradient(90% 40% at 50% 10%, #27413b, #0b1312)`,
  card: {
    background: `url("${window}") 50% 0 / 100% auto no-repeat, linear-gradient(180deg, #1a3431, #0e1d1b 70%)`,
    borderColor: "rgba(255, 228, 176, .3)",
    boxShadow: "0 34px 60px -22px #000, inset 0 1px 0 rgba(255, 240, 210, .12)",
  },
  room: [24, 16, 24],
  pad: [92, 24, 22],
  logo: { src: logoPage, style: { height: 72, filter: "drop-shadow(0 0 5px rgba(255, 236, 200, .6)) drop-shadow(0 0 18px rgba(255, 214, 150, .4))" } },
  say: { margin: "20px auto 16px", fontSize: 55, lineHeight: 0.86, whiteSpace: "nowrap", color: "#ffe3a8" },
  thanks: { fontSize: 76, lineHeight: 0.9, color: "#ffe3a8" },
  badge: avocado,
  mark,
  script: "'Allison'",
  letters: "Jost",
};
