// THE FALLING EFFECT'S SETTING: which theme falls on the rating page, and how many items.
// Settings > Effects saves it (site_settings, key "effect"); src/main.jsx loads it before the page shows.
// The themes themselves (pictures and motion) are in src/effects/.
import { EFFECT_THEMES } from "../config/settings";

export const STRENGTHS = ["subtle", "normal", "lively"];

// The live setting the rating page reads. Filled in by applyEffectSettings.
export const EFFECT = { theme: "off", strength: "normal" };

// A saved value made safe: a theme this site offers (EFFECT_THEMES) or "off", and a known strength.
export function readEffect(saved) {
  const theme = EFFECT_THEMES.includes(saved?.theme) ? saved.theme : "off";
  const strength = STRENGTHS.includes(saved?.strength) ? saved.strength : "normal";
  return { theme, strength };
}

export function applyEffectSettings(saved) {
  Object.assign(EFFECT, readEffect(saved));
}
