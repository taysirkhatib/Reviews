// THE RATING PAGE'S DECORATION: which theme falls on the rating page and how many items, and the fine
// background lines drawn on the rating card and how strong they are.
// Settings > Effects saves it (site_settings, key "effect"); src/main.jsx loads it before the page shows.
// The falling themes and the line designs themselves are in src/effects/.
import { EFFECT_THEMES } from "../config/settings";

export const STRENGTHS = ["subtle", "normal", "lively"];

// background lines: the designs (drawn in src/effects/lines.js) and the strengths admins can pick (opacity)
export const LINE_DESIGNS = ["classic", "corners", "sunrise", "frame", "double", "hanging"];
export const LINE_STRENGTHS = [0.2, 0.35, 0.5, 0.65, 0.8, 1];
const DEFAULT_LINE_STRENGTH = 0.65;

// The live setting the rating page reads. Filled in by applyEffectSettings.
export const EFFECT = { theme: "off", strength: "normal", lines: "off", lineStrength: DEFAULT_LINE_STRENGTH };

// A saved value made safe: a theme this site offers (EFFECT_THEMES) or "off", a known strength, a line design
// or "off", and one of LINE_STRENGTHS. Values saved before the lines existed simply get no lines.
export function readEffect(saved) {
  const theme = EFFECT_THEMES.includes(saved?.theme) ? saved.theme : "off";
  const strength = STRENGTHS.includes(saved?.strength) ? saved.strength : "normal";
  const lines = LINE_DESIGNS.includes(saved?.lines) ? saved.lines : "off";
  const lineStrength = LINE_STRENGTHS.includes(saved?.lineStrength) ? saved.lineStrength : DEFAULT_LINE_STRENGTH;
  return { theme, strength, lines, lineStrength };
}

export function applyEffectSettings(saved) {
  Object.assign(EFFECT, readEffect(saved));
}
