// BACKGROUND LINES: fine lines drawn behind the rating card, chosen in Settings > Effects (the ids are
// LINE_DESIGNS in src/core/effect.js). Each design draws itself for the card's size in px (w × h) and returns
// [path, opacity] pairs; its strongest line is 1, and the admin's line strength sets the overall opacity.
// The colour is the palette's --accent-soft (src/config/palette.css).

const r1 = (n) => Math.round(n * 10) / 10;

// Arches that rise from the bottom reach up to a point measured on a usual card (768 px tall, like the small
// pictures in Settings), not on a taller one: when the card grows (a low rating opens more boxes, more
// questions), their tops stay where they were and only their straight sides get longer, so the lines still run
// from near the top to the bottom. A shorter card measures from its own height, as before.
const USUAL_HEIGHT = 768;
const riseTo = (h, offset) => Math.min(h, USUAL_HEIGHT) - offset;

// a tall arch: straight sides from `base` up to `top`, then a half circle of radius r over them
// (hanging = upside down: the sides come down from `base` and the half circle is at the bottom)
function arch(cx, base, top, r, opacity, hanging = false) {
  const d = `M${r1(cx - r)} ${r1(base)}V${r1(top)}A${r} ${r} 0 0 ${hanging ? 0 : 1} ${r1(cx + r)} ${r1(top)}V${r1(base)}`;
  return [d, r1(opacity)];
}

// a small four-point sparkle
function sparkle(cx, cy, r) {
  const d = `M${cx} ${cy - r}Q${cx} ${cy} ${cx + r} ${cy}Q${cx} ${cy} ${cx} ${cy + r}Q${cx} ${cy} ${cx - r} ${cy}Q${cx} ${cy} ${cx} ${cy - r}Z`;
  return [d, 1];
}

export const LINE_ART = {
  classic: {
    name: "Classic",
    text: "Arches rise from the bottom-left; small ones hang top-right.",
    draw: (w, h) => [
      ...[110, 140, 170, 200, 230, 260].map((r, i) => arch(-20, h + 20, riseTo(h, 230 + r * 0.9), r, 1 - i * 0.12)),
      ...[50, 72, 94].map((r, i) => arch(w + 10, -20, 70 + r * 0.4, r, 0.75 - i * 0.18, true)),
    ],
  },
  corners: {
    name: "Both corners",
    text: "Arches rise from both bottom corners and frame the questions.",
    draw: (w, h) => [
      ...[90, 118, 146, 174, 202].map((r, i) => arch(-30, h + 20, riseTo(h, 210 + r * 0.8), r, 1 - i * 0.15)),
      ...[70, 96, 122, 148].map((r, i) => arch(w + 30, h + 20, riseTo(h, 150 + r * 0.8), r, 0.85 - i * 0.16)),
    ],
  },
  sunrise: {
    name: "Sunrise",
    text: "Half rings rise from behind the send button.",
    draw: (w, h) =>
      [130, 170, 210, 250, 290, 330].map((r, i) => [
        `M${r1(w / 2 - r)} ${h + 40}A${r} ${r} 0 0 1 ${r1(w / 2 + r)} ${h + 40}`,
        r1(1 - i * 0.14),
      ]),
  },
  frame: {
    name: "Frame",
    text: "One tall arch, drawn twice, around the whole page, with a sparkle on top.",
    draw: (w, h) => {
      const outer = w / 2 - 14;
      return [arch(w / 2, h - 14, 32 + outer, outer, 1), arch(w / 2, h - 22, 32 + outer, outer - 8, 0.5), sparkle(w / 2, 20, 7)];
    },
  },
  double: {
    name: "Double lines",
    text: "The classic arches, each drawn as a pair of lines.",
    draw: (w, h) => [
      ...[120, 160, 200, 240].flatMap((r, i) => {
        const top = riseTo(h, 230 + r * 0.9);
        return [arch(-20, h + 20, top, r, 1 - i * 0.18), arch(-20, h + 20, top, r + 6, 0.55 - i * 0.1)];
      }),
      ...[56, 86].flatMap((r, i) => [
        arch(w + 10, -20, 80 + r * 0.4, r, 0.75 - i * 0.2, true),
        arch(w + 10, -20, 80 + r * 0.4, r + 6, 0.4 - i * 0.1, true),
      ]),
    ],
  },
  hanging: {
    name: "Hanging",
    text: "Big arches hang from the top-right; small ones rise bottom-left.",
    draw: (w, h) => [
      ...[80, 108, 136, 164, 192].map((r, i) => arch(w + 20, -20, 150 + r * 0.7, r, 1 - i * 0.16, true)),
      ...[44, 66, 88].map((r, i) => arch(-10, h + 20, h - 60 - r * 0.5, r, 0.7 - i * 0.18)),
    ],
  },
};

// The owner dashboard's lines (always the same; DASHBOARD_LINES in src/config/settings.js turns them off):
// arches hanging into the top-right corner, behind the header, and two small ones rising at the bottom-left.
export const DASHBOARD_ART = {
  name: "Dashboard corner",
  draw: (w, h) => [
    ...[60, 86, 112, 138, 164].map((r, i) => arch(w + 10, -20, 40 + r * 0.55, r, 1 - i * 0.17, true)),
    ...[40, 62].map((r, i) => arch(-10, h + 20, h - 20 - r * 0.4, r, 0.6 - i * 0.2)),
  ],
};
