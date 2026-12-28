// A SHOP'S LOOK as the preview's variables (styles/phone.css)
import { sideOf, turned } from "../../src/core/look";
import { tones } from "../../src/core/tones";

export { readable } from "../../src/core/colours";

export const lookVars = (look) => ({
  "--p-page": look.page,
  "--p-card": look.card,
  "--p-text": look.text,
  "--p-stars": look.stars,
  "--p-button": look.button,
  "--p-on": look.onButton,
  "--p-font": `'${look.font}'`,
});

// An AI report's page (src/report/) on the shop's own paper: the --light-* colours of its folder (`paper`, or null), or made
// from the light side of its look, as on its dashboard (src/core/tones.js)
export function paperVars(look, paper) {
  const made = () => tones(sideOf(look) === "light" ? look : turned(look), () => "");
  const list = Object.entries(paper || made()).map(([name, colour]) => [`--light-${name}`, colour]);
  return { ...Object.fromEntries(list), "--font-brand": `'${look.font}'`, "--font-body": '"Plus Jakarta Sans", Cairo, sans-serif' };
}
