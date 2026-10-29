import { useMemo } from "react";
import { averageScore } from "../../../../shared/lib/format";
import { chartDays } from "../../lib/timeFilter";

const W = 720;
const H = 260;
const PAD = { left: 30, right: 10, top: 10, bottom: 24 };

// One bucket per day: how many reviews, and the sum of each review's exact average.
function buildBuckets(reviews, range) {
  const buckets = chartDays(reviews, range).map((date) => ({ date, n: 0, sum: 0 }));
  const indexByDay = new Map(buckets.map((b, i) => [b.date.toDateString(), i]));

  reviews.forEach((review) => {
    const i = indexByDay.get(new Date(review.created_at).toDateString());
    if (i !== undefined) {
      buckets[i].n += 1;
      buckets[i].sum += averageScore([review]);
    }
  });
  return buckets;
}

// Daily average rating (line) + reviews per day (bars) as a scalable SVG.
export default function TrendChart({ reviews, range }) {
  const buckets = useMemo(() => buildBuckets(reviews, range), [reviews, range]);

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const step = plotW / buckets.length;
  const maxCount = Math.max(1, ...buckets.map((b) => b.n));
  const yFor = (rating) => PAD.top + plotH - ((rating - 1) / 4) * plotH;
  const labelEvery = Math.ceil(buckets.length / 8);

  const points = buckets
    .map((b, i) => (b.n ? { x: PAD.left + i * step + step / 2, y: yFor(b.sum / b.n), b } : null))
    .filter(Boolean);

  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Daily average rating and reviews per day">
        {[1, 2, 3, 4, 5].map((rating) => (
          <g key={rating}>
            <line x1={PAD.left} x2={W - PAD.right} y1={yFor(rating)} y2={yFor(rating)} className="gl" />
            <text x={PAD.left - 6} y={yFor(rating) + 3} className="ax" textAnchor="end">
              {rating}
            </text>
          </g>
        ))}

        {buckets.map((b, i) => {
          const height = (b.n / maxCount) * plotH * 0.4;
          return (
            <rect
              key={i}
              x={PAD.left + i * step + step * 0.2}
              y={PAD.top + plotH - height}
              width={step * 0.6}
              height={height}
              className="bar-c"
            >
              <title>{`${b.date.toLocaleDateString()}: ${b.n} reviews`}</title>
            </rect>
          );
        })}

        {points.length > 1 && (
          <polyline
            className="ln"
            points={points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
          />
        )}

        {points.map((p) => (
          <circle key={p.x} cx={p.x} cy={p.y} r="3.5" className="dt">
            <title>{`${p.b.date.toLocaleDateString()}: avg ${(p.b.sum / p.b.n).toFixed(1)} (${p.b.n} reviews)`}</title>
          </circle>
        ))}

        {buckets.map((b, i) =>
          i % labelEvery ? null : (
            <text key={i} x={PAD.left + i * step + step / 2} y={H - 6} className="ax" textAnchor="middle">
              {`${b.date.getDate()}/${b.date.getMonth() + 1}`}
            </text>
          )
        )}
      </svg>
      <p className="legend">Line: average rating per day &nbsp;·&nbsp; Bars: number of reviews</p>
    </>
  );
}
