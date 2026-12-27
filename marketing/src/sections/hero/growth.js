// THE GROWING LINE: it starts as the line of the chart on the laptop (Dashboard.jsx), leaves the screen and ends as an arrow.
// Everything is measured on the stage, which is 1440 x 800.
export const RATINGS = [3.7, 3.8, 3.7, 3.9, 4.0, 3.9, 4.1, 4.2, 4.2, 4.4, 4.5, 4.6];

// from the owner's screen (880 wide) to the stage, where it is drawn 640 wide
const SCALE = 640 / 880;
const onStage = (x, y) => [610 + x * SCALE, 250 + y * SCALE];
const POINTS = RATINGS.map((rating, i) => onStage(124.5 + i * 42.5, 265 + (4.6 - rating) * 184.5));

// curves of four points each: along the chart, then two of its own up to the tip
const END = POINTS[POINTS.length - 1];
const CURVES = POINTS.slice(1).map((to, i) => {
  const from = POINTS[i];
  const bend = (to[0] - from[0]) / 2.2;
  return [from, [from[0] + bend, from[1]], [to[0] - bend, to[1]], to];
});
CURVES.push([END, [END[0] + 62, END[1] - 6], [1112, 214], [1178, 180]], [[1178, 180], [1226, 155], [1296, 158], [1356, 78]]);

const pair = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
export const SPINE = `M${pair(CURVES[0][0])}${CURVES.map((curve) => `C${curve.slice(1).map(pair).join(" ")}`).join("")}`;

// the same line as many short steps, so that it can get wider on its way
const between = ([a, b, c, d], part) => {
  const rest = 1 - part;
  return [0, 1].map((i) => rest ** 3 * a[i] + 3 * rest ** 2 * part * b[i] + 3 * rest * part ** 2 * c[i] + part ** 3 * d[i]);
};
const STEPS = CURVES.flatMap((curve, i) => {
  const count = i < POINTS.length - 1 ? 6 : 26;
  return Array.from({ length: count }, (_, step) => between(curve, step / count));
});
STEPS.push([1356, 78]);

const LENGTHS = [0];
for (let i = 1; i < STEPS.length; i++) {
  LENGTHS.push(LENGTHS[i - 1] + Math.hypot(STEPS[i][0] - STEPS[i - 1][0], STEPS[i][1] - STEPS[i - 1][1]));
}
const TOTAL = LENGTHS[LENGTHS.length - 1];
const LEAVES = LENGTHS[(POINTS.length - 1) * 6]; // where it leaves the chart
const widthAt = (length) => (length < LEAVES ? 5 : 5 + 19 * ((length - LEAVES) / (TOTAL - LEAVES)) ** 0.8);

// one edge of the band: side 1 or -1
const edge = (side) =>
  STEPS.map(([x, y], i) => {
    const before = STEPS[Math.max(0, i - 1)];
    const after = STEPS[Math.min(STEPS.length - 1, i + 1)];
    const across = after[0] - before[0];
    const down = after[1] - before[1];
    const out = (side * widthAt(LENGTHS[i])) / 2 / Math.hypot(across, down);
    return pair([x - down * out, y + across * out]);
  });

const band = (start) => `M${edge(1).slice(start).join("L")}L${edge(-1).slice(start).reverse().join("L")}z`;
export const RIBBON = band(0);
export const SHADE = band(STEPS.findIndex(([, y]) => y < 238)); // only outside the laptop
