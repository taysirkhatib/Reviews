// COLOURS: how well two of them read on each other, and mixing them. A colour is "#rrggbb".
const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export const lightOf = (hex) => {
  const [r, g, b] = parts(hex).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
// 1 (the same) to 21 (black on white); 4.5 is what small text needs
export const readable = (a, b) => (Math.max(lightOf(a), lightOf(b)) + 0.05) / (Math.min(lightOf(a), lightOf(b)) + 0.05);

// `part` (0 to 1) of b in a
export const mix = (a, b, part) => {
  const [from, to] = [parts(a), parts(b)];
  return `#${from.map((v, i) => Math.round(v + (to[i] - v) * part).toString(16).padStart(2, "0")).join("")}`;
};
// `colour` moved towards `end` until it reads on `on`
export function readableOn(colour, on, end, wanted = 4.5) {
  let part = 0;
  while (part < 1 && readable(mix(colour, end, part), on) < wanted) part += 0.1;
  return mix(colour, end, Math.min(1, part));
}
