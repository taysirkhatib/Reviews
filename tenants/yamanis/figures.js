// No figures stand on this shop's questions (tenants/blend/figures.js is an example).
//
// THE SCENE: the pizza room. Dark tiles behind the card, lit from above, and a red and white checkered cloth along its top.
// (tenants/_template/figures.js explains each line)
import pizza from "./icons/pizza.svg";
import swirl from "./icons/swirl.svg";

export const FIGURES = null;

const tile = (x, y, colour) => `<rect x="${x}" y="${y}" width="44" height="20" rx="1.5" fill="${colour}"/>`;
const tiles = [tile(1, 1, "#37343a"), tile(47, 1, "#312e34"), tile(-22, 23, "#343137"), tile(24, 23, "#3b383e"), tile(70, 23, "#343137")];
const wall = `<svg xmlns="http://www.w3.org/2000/svg" width="92" height="44"><rect width="92" height="44" fill="#1e1c20"/>${tiles.join("")}</svg>`;

export const SCENE = {
  wall: `radial-gradient(100% 100% at 50% 0, rgba(255, 241, 210, .2), rgba(11, 10, 12, .62)), url("data:image/svg+xml,${encodeURIComponent(wall)}") #1e1c20`,
  band: "conic-gradient(#cf2430 25%, #fff8ee 0 50%, #cf2430 0 75%, #fff8ee 0) 0 0 / 16px 16px",
  badge: pizza,
  mark: swirl,
  script: "'Style Script'",
  letters: "Figtree",
};
