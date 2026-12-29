// No figures stand on this shop's questions (tenants/blend/figures.js is an example).
//
// THE SCENE: the chef diver. He looks over the top of the cream card, in black water with bubbles.
// (tenants/_template/figures.js explains each line)
import diverPage from "./icons/diver-page.svg";
import mark from "./icons/mark.svg";
import sub from "./icons/sub.svg";
import wall from "./icons/wall.svg";

export const FIGURES = null;

export const SCENE = {
  wall: `url("${wall}") 50% 0 no-repeat, radial-gradient(110% 60% at 50% 0, #33281f, #0d0a08 78%)`,
  card: { background: "#fff9ef", borderColor: "rgba(255, 255, 255, .9)", boxShadow: "0 -4px 18px -6px rgba(0, 0, 0, .5), 0 34px 56px -26px #000" },
  room: [162, 16, 24],
  pad: [36, 24, 22],
  art: [{ src: diverPage, style: { left: "calc(50% - 82px)", top: -146, width: 164 } }],
  logo: { style: { height: 141.5, margin: "-6px auto" } },
  say: { margin: "16px auto 18px", fontSize: 30, lineHeight: 1.15, whiteSpace: "nowrap" },
  thanks: { fontSize: 44 },
  badge: sub,
  mark,
  script: "'Abril Fatface'",
  letters: "Albert Sans",
};
