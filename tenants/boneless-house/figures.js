// No figures stand on this shop's questions (tenants/blend/figures.js is an example).
//
// THE SCENE: the yellow tape. The slogan runs across the card on a strip of tape, in a black room with its name on the wall and tubes of light.
// (tenants/_template/figures.js explains each line)
import logoPage from "./icons/logo-page.svg";
import mark from "./icons/mark.svg";
import wall from "./icons/wall.svg";

export const FIGURES = null;

// half a tube of light at each end of a piece 128 px wide: the pieces side by side make whole ones
const tube = "#fffdf6 0 3px, rgba(255, 248, 225, .5) 3px, rgba(255, 238, 190, .16) 14px, transparent 42px 86px, rgba(255, 238, 190, .16) 114px, rgba(255, 248, 225, .5) 125px, #fffdf6 125px";
const tape = {
  width: "auto",
  padding: "7px 0 9px",
  lineHeight: 1.2,
  whiteSpace: "nowrap",
  textTransform: "uppercase",
  textShadow: "none",
  color: "#12100e",
  background: "#ffc814",
  boxShadow: "0 12px 20px -8px rgba(0, 0, 0, .8)",
  transform: "rotate(-2.4deg)",
  animation: "none",
};

export const SCENE = {
  wall: `linear-gradient(90deg, ${tube}) 50% 0 / 128px 100%, url("${wall}"), linear-gradient(180deg, #24211c, #100e0c 40%, #0b0a09)`,
  card: {
    background: "linear-gradient(180deg, #1d1a16, #100e0c 70%)",
    borderColor: "rgba(242, 199, 19, .42)",
    boxShadow: "0 34px 60px -18px #000, 0 0 0 6px rgba(11, 10, 9, .55), inset 0 1px 0 rgba(255, 255, 255, .1)",
  },
  room: [76, 20, 34],
  pad: [58, 22, 22],
  logo: { src: logoPage, style: { height: 83.6 } },
  say: { ...tape, margin: "24px -31px 26px", fontSize: 28 },
  thanks: { ...tape, margin: "24px -31px 26px", fontSize: 40 },
  badge: mark,
  mark,
  script: "'Anton'",
  letters: "Montserrat",
};
