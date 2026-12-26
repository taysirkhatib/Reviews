// THE RATING PAGE'S DECORATION: which theme falls on the rating page and how many items, and the fine
// background lines drawn on the rating card and how strong they are.
// Settings > Effects saves it (site_settings, key "effect"); src/main.jsx loads it before the page shows.
// The falling themes and the line designs themselves are in src/effects/.
import { EFFECT_THEMES } from "../config/settings";

export const STRENGTHS = ["subtle", "normal", "lively"];

// background lines: the designs (drawn in src/effects/lines.js) and the strengths to pick from (opacity)
export const LINE_DESIGNS = ["classic", "corners", "sunrise", "frame", "double", "hanging"];
export const LINE_STRENGTHS = Array.from({ length: 17 }, (_, i) => (20 + i * 5) / 100); // 20%, 25% … 100%
const DEFAULT_LINE_STRENGTH = 0.65;

// The live setting the rating page reads. Filled in by applyEffectSettings.
// icons: the brand theme's pictures left on in Settings > Effects (ids from src/effects/themes.js), or null = all.
export const EFFECT = { theme: "off", strength: "normal", lines: "off", lineStrength: DEFAULT_LINE_STRENGTH, icons: null };

// Picked picture ids made safe: a short list of short, different texts, or null (all). Ids no theme knows
// are skipped where the pictures are chosen (withPicked in src/effects/themes.js).
function readIcons(saved) {
  if (!Array.isArray(saved)) return null;
  const ids = [...new Set(saved.filter((id) => typeof id === "string" && id.length > 0 && id.length <= 40))].slice(0, 20);
  return ids.length ? ids : null;
}

// A saved value made safe: a theme this site offers (EFFECT_THEMES) or "off", a known strength, a line design
// or "off", one of LINE_STRENGTHS, and the picked pictures. Values saved before the lines or the picking
// existed simply get no lines and all the pictures.
export function readEffect(saved) {
  const theme = EFFECT_THEMES.includes(saved?.theme) ? saved.theme : "off";
  const strength = STRENGTHS.includes(saved?.strength) ? saved.strength : "normal";
  const lines = LINE_DESIGNS.includes(saved?.lines) ? saved.lines : "off";
  const lineStrength = LINE_STRENGTHS.includes(saved?.lineStrength) ? saved.lineStrength : DEFAULT_LINE_STRENGTH;
  return { theme, strength, lines, lineStrength, icons: readIcons(saved?.icons) };
}

export function applyEffectSettings(saved) {
  Object.assign(EFFECT, readEffect(saved));
}
