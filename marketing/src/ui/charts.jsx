// CHARTS: a smooth line through points, and the small line chart that stands in several pictures

export const curve = (points) =>
  points
    .map(([x, y], i) => {
      if (i === 0) return `M${x} ${y}`;
      const [fromX, fromY] = points[i - 1];
      const bend = (x - fromX) / 2.2;
      return `C${(fromX + bend).toFixed(1)} ${fromY} ${(x - bend).toFixed(1)} ${y} ${x} ${y}`;
    })
    .join("");

// Where the values of a chart stand. low and high: the values at its foot and at its top
export const plot = (values, { x = 0, y = 0, width, height, low, high }) =>
  values.map((value, i) => [
    +(x + (i * width) / (values.length - 1)).toFixed(1),
    +(y + height - ((value - low) / (high - low)) * height).toFixed(1),
  ]);

// The colour under a line, which fades out towards the foot. It takes the text colour around it
export const Fade = ({ id, opacity = 0.3 }) => (
  <linearGradient id={id} x2="0" y2="1">
    <stop stopColor="currentColor" stopOpacity={opacity} />
    <stop offset="1" stopColor="currentColor" stopOpacity="0" />
  </linearGradient>
);

export function Spark({ id, values, width, height }) {
  const points = plot(values, { y: 4, width, height: height - 8, low: Math.min(...values), high: Math.max(...values) });
  const line = curve(points);
  const [x, y] = points[points.length - 1];
  return (
    <svg className="spark" width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none" aria-hidden="true">
      <Fade id={id} />
      <path d={`${line}V${height}H0z`} fill={`url(#${id})`} />
      <path className="spark-line" d={line} pathLength="1" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx={x} cy={y} r="3.6" fill="currentColor" />
    </svg>
  );
}
