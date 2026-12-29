// No figures stand on this shop's questions (tenants/blend/figures.js is an example).
//
// THE SCENE: the green badge. The logo's sandwich stands in a round badge that rises out of the cream card, on a green wall with the logo printed faintly on it.
// (tenants/_template/figures.js explains each line)
import burger from "./icons/burger.svg";
import line from "./icons/line.svg";
import logoPage from "./icons/logo-page.svg";
import mark from "./icons/mark.svg";
import wall from "./icons/wall.svg";

export const FIGURES = null;

export const SCENE = {
  wall: `url("${wall}"), radial-gradient(110% 60% at 50% 0, #12705a, #00392d 78%)`,
  card: { background: "#fffdf6", borderColor: "rgba(255, 253, 246, .9)", boxShadow: "0 34px 60px -26px rgba(0, 18, 13, .75), 0 4px 12px rgba(0, 18, 13, .18)" },
  room: [74, 16, 24],
  pad: [14, 24, 22],
  art: [{ style: { left: "calc(50% - 58px)", top: -66, width: 116, height: 116, borderRadius: "50%", background: "#fffdf6" } }],
  logo: { src: logoPage, style: { height: 165, marginTop: -53 } },
  say: { margin: "18px auto 17px", padding: "0 6px 15px", fontSize: 37, lineHeight: 1.1, whiteSpace: "nowrap", color: "#0b5a47", background: `url("${line}") 50% 100% / 132px 12px no-repeat` },
  thanks: { fontSize: 48, color: "#0b5a47" },
  badge: burger,
  mark,
  script: "'Yesteryear'",
  letters: "Montserrat",
};
