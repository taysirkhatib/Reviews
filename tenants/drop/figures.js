// No figures stand on this shop's questions (tenants/blend/figures.js is an example).
//
// THE SCENE: the cup tiles. The cream card stands on a row of the painted tiles of its cups.
// (tenants/_template/figures.js explains each line)
import cup from "./icons/cup.svg";
import mark from "./icons/mark.svg";
import tiles from "./icons/tiles.svg";

export const FIGURES = null;

export const SCENE = {
  wall: "radial-gradient(120% 60% at 50% 0, #f8ebda, #ebd6bc)",
  card: {
    background: `url("${tiles}") 50% 100% / 100% 42px no-repeat, #fffaf1`,
    borderColor: "rgba(75, 59, 54, .2)",
    boxShadow: "0 34px 56px -28px rgba(75, 59, 54, .6), 0 3px 10px rgba(75, 59, 54, .08)",
  },
  room: [24, 16, 24],
  pad: [40, 24, 60],
  logo: { style: { height: 155, margin: "-6px auto -7px" } },
  say: { margin: "15px auto 17px", fontSize: 40, lineHeight: 1.15, whiteSpace: "nowrap", color: "#8e3f37" },
  thanks: { fontSize: 56, color: "#8e3f37" },
  badge: cup,
  mark,
  script: "'Sacramento'",
  letters: "Outfit",
};
