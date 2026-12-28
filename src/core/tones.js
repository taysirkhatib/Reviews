// THE SIX COLOURS OF A LOOK (core/look.js) SPREAD OVER EVERY PAGE: a value for each colour in palette.css (tenants/<shop>/), for the
// customer pages, the login, the dashboard by night and by day (--light-…) and what is printed.
//
// The dashboard has both sides of its look, and a sun / moon button. Colours with a meaning (low ratings, the lines of a
// chart) stay the folder's, moved only as far as they need to be read on the new boxes.
import { LOOK as FILE } from "@shop/look";
import { mix, readable, readableOn } from "./colours";
import { COLOURS, printColours, sideOf, turned } from "./look";

const WHITE = "#ffffff";
const BLACK = "#000000";

// `was(name)`: that colour in palette.css
export function tones(look, was) {
  const { page, card, text, stars, button, onButton } = look;
  const light = sideOf(look) === "light";
  const hard = readable(text, page) < readable(text, card) ? page : card; // where words are hardest to read
  const words = (colour) => readableOn(colour, hard, text);
  const marks = (colour) => readableOn(colour, hard, text, 3);
  // the words on a filled colour: the look's own light or dark one
  const on = (colour) => {
    const [dark, pale] = light ? [text, card] : [card, text];
    return readable(BLACK, colour) > readable(WHITE, colour) ? readableOn(dark, colour, BLACK) : readableOn(pale, colour, WHITE);
  };
  const glow = mix(page, card, 0.6);
  const okay = mix(card, text, 0.3);
  const happy = words(stars);
  const filled = readable(button, card) >= 3; // the button's colour stands out on the boxes
  const set = {
    accent: words(stars),
    "accent-soft": stars,
    "accent-words": words(stars),
    bg: page,
    "bg-glow": glow,
    surface: page,
    "surface-glow": glow,
    "surface-end": page,
    text,
    ink: text,
    muted: words(mix(text, card, 0.3)),
    border: mix(page, text, 0.13),
    "bar-from": stars,
    "bar-to": mix(stars, text, 0.25),
    "button-top": mix(button, WHITE, 0.12),
    "button-bottom": mix(button, BLACK, 0.05),
    "button-edge": mix(button, WHITE, 0.35),
    "button-text": onButton,
    shine: light ? words(stars) : WHITE,
    field: light ? mix(card, page, 0.25) : card,
    "field-border": mix(card, text, 0.16),
    placeholder: words(mix(text, card, 0.4)),
    "star-empty": mix(card, text, 0.2),
    panel: card,
    "panel-end": light ? card : mix(card, page, 0.35),
    raised: light ? mix(card, WHITE, 0.4) : mix(card, text, 0.07),
    shadow: light ? `color-mix(in srgb, ${text} 35%, transparent)` : BLACK,
    okay,
    "on-okay": on(okay),
    happy,
    "on-happy": on(happy),
    strong: filled ? button : text,
    "on-strong": filled ? onButton : card,
    "strong-accent": readableOn(stars, filled ? button : text, filled ? onButton : card),
  };
  const now = (name) => was((light ? "light-" : "") + name);
  const read = { good: words, danger: words, "danger-text": words, "danger-hover": words, error: marks, "error-text": words, unhappy: words };
  for (let i = 1; i <= 6; i++) read[`chart-${i}`] = marks;
  for (const [name, move] of Object.entries(read)) {
    const colour = now(name) || now("danger");
    if (colour) set[name] = move(colour);
  }
  if (set.unhappy) set["on-unhappy"] = on(set.unhappy);
  return set;
}

// The stylesheet that goes over palette.css, whose colours are in `css` (the computed style of <html>), or "" when they are
// right as they are.
//   guest    what guests see (guestLook), on their pages and the login
//   look     the dashboard's
//   coded    the shop has its own folder: what is printed stays in the colours of its design
export function lookCss({ look, guest, coded, css }) {
  const read = (name) => css.getPropertyValue(`--${name}`).trim();
  const same = (a, b) => COLOURS.every((part) => a[part] === b[part]);
  // every colour of a look; those of the folder's own are finer in palette.css
  function all(one) {
    const set = tones(one, (name) => /^#[0-9a-f]{6}$/i.exec(read(name))?.[0]);
    if (same(one, FILE)) for (const name of Object.keys(set)) set[name] = read(name) || set[name];
    return set;
  }
  // (a name palette.css doesn't have is left out)
  const list = (set, prefix = "") =>
    Object.entries(set)
      .filter(([name]) => read(prefix + name))
      .map(([name, colour]) => `--${prefix}${name}:${colour};`)
      .join("");

  const light = sideOf(look) === "light";
  const back = (same(look, FILE) && FILE.other) || turned(look); // the dashboard's other theme
  let text = "";
  if (!same(guest, FILE)) text += `:root{${list(all(guest))}}`;
  if (!same(look, FILE)) {
    const { text: ink, muted, accent } = printColours(look);
    const tint = (part) => mix(WHITE, ink, part);
    const print = { text: ink, muted, accent, "star-empty": tint(0.16), line: tint(0.28), divider: tint(0.18), row: tint(0.09), button: tint(0.05) };
    text += `:root{${list(all(light ? look : back), "light-")}${coded ? "" : list(print, "print-")}}`;
  }
  if (!same(guest, look)) text += `.card.dash,[data-dash-theme]{${list(all(look))}}`;
  if (light) text += `.card.dash[data-theme="dark"],body[data-dash-theme="dark"]{${list(all(back))}}`;
  return text;
}
