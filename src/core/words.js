// THE RATING PAGE'S OWN WORDS: the line under the shop's name, the one under the phone box (after good or low stars), the
// button and the page after sending. They are changed in super admin (Rating page > Words) and saved in site_settings
// as "words": { line, good: [English, Arabic], low, send, thanks, text, soon }. A shop starts with its folder's
// language.js, which also holds the words that can't be changed there.
import { WORDS as FILE } from "@shop/language";

export const SAY_MAX = 120;
// the name it is saved under → its name in language.js
const NAMES = { good: "goodNote", low: "contactNote", send: "send", thanks: "thanks", text: "thanksText", soon: "soon" };

const say = (value) => (typeof value === "string" ? value.trim().slice(0, SAY_MAX) : "");

// The saved words, with what is missing or empty from `file` (the shop's language.js). An empty Arabic shows the English.
export function readWords(saved, file = FILE) {
  const words = { line: say(saved?.line) || file.en.line };
  for (const [key, name] of Object.entries(NAMES)) {
    const [en, ar] = Array.isArray(saved?.[key]) ? saved[key].map(say) : [];
    words[key] = en ? [en, ar || ""] : [file.en[name], file.ar[name]];
  }
  return words;
}

// Puts the saved words where the rating page reads them (src/main.jsx).
export function applyWordSettings(saved) {
  const words = readWords(saved);
  FILE.en.line = words.line;
  for (const [key, name] of Object.entries(NAMES)) {
    FILE.en[name] = words[key][0];
    FILE.ar[name] = words[key][1] || words[key][0];
  }
}
