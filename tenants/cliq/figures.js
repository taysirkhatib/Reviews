// No figures stand on this shop's questions (tenants/blend/figures.js is an example).
//
// THE SCENE: the stripes. The blue and white stripes of its cups come down the top of a cream card and fade out behind the logo.
// (tenants/_template/figures.js explains each line)
import croissant from "./icons/croissant.svg";
import logoPage from "./icons/logo-page.svg";
import mark from "./icons/mark.svg";

export const FIGURES = null;

export const SCENE = {
  wall: "radial-gradient(120% 60% at 50% 0, #d9eaf8, #a9ccea)",
  card: {
    background:
      "linear-gradient(180deg, rgba(255, 251, 244, 0), rgba(255, 251, 244, .45) 102px, #fffbf4 226px), repeating-linear-gradient(90deg, #b4d3f0 0 calc(100% / 15), #fffbf4 0 calc(200% / 15))",
    borderColor: "rgba(255, 255, 255, .9)",
    boxShadow: "0 34px 56px -28px rgba(50, 60, 90, .6), 0 3px 10px rgba(60, 70, 100, .12)",
  },
  room: [24, 16, 24],
  pad: [48, 24, 22],
  logo: { src: logoPage, style: { height: 144, transform: "translateX(-14px)" } },
  say: { margin: "18px auto", fontSize: 41, lineHeight: 1.1, whiteSpace: "nowrap" },
  thanks: { fontSize: 54 },
  badge: croissant,
  mark,
  script: "'Sacramento'",
  letters: "Montserrat",
};
