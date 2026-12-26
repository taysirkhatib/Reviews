// a smooth line through points [[x, y], …] that never goes past them, as an SVG path
export const r1 = (n) => Math.round(n * 10) / 10;

export function curve(points) {
  const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const lean = points.map((_, i) => {
    if (i === 0) return slope[0] || 0;
    if (i === points.length - 1) return slope[i - 1];
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return points
    .map(([x, y], i) => {
      if (!i) return `M${r1(x)} ${r1(y)}`;
      const [a, b] = points[i - 1];
      const third = (x - a) / 3;
      return `C${r1(a + third)} ${r1(b + lean[i - 1] * third)} ${r1(x - third)} ${r1(y - lean[i] * third)} ${r1(x)} ${r1(y)}`;
    })
    .join("");
}
