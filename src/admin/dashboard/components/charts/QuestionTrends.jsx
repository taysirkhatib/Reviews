import { useMemo } from "react";
import { QUESTIONS } from "../../../../config/questions";
import { chartDays } from "../../lib/timeFilter";

const W = 720;
const H = 260;
const PAD = { left: 30, right: 10, top: 10, bottom: 24 };
// one colour per question, in order (theme-aware: --chart-N / --light-chart-N in src/config/palette.css)
const COLORS = [1, 2, 3, 4, 5, 6].map((n) => `var(--chart-${n})`);

// One bucket per day with the sum and count of each question's ratings.
function buildBuckets(reviews, range) {
  const buckets = chartDays(reviews, range).map((date) => ({ date, sums: {}, counts: {} }));
  const indexByDay = new Map(buckets.map((b, i) => [b.date.toDateString(), i]));

  reviews.forEach((review) => {
    const bucket = buckets[indexByDay.get(new Date(review.created_at).toDateString())];
    if (!bucket) return;
    QUESTIONS.forEach((q) => {
      if (!review[q.key]) return;
      bucket.sums[q.key] = (bucket.sums[q.key] || 0) + review[q.key];
      bucket.counts[q.key] = (bucket.counts[q.key] || 0) + 1;
    });
  });
  return buckets;
}

// One line per question: its daily average rating over time.
export default function QuestionTrends({ reviews, range }) {
  const buckets = useMemo(() => buildBuckets(reviews, range), [reviews, range]);

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const step = plotW / buckets.length;
  const yFor = (rating) => PAD.top + plotH - ((rating - 1) / 4) * plotH;
  const labelEvery = Math.ceil(buckets.length / 8);

  const series = QUESTIONS.map((question, i) => ({
    question,
    color: COLORS[i % COLORS.length],
    points: buckets
      .map((b, index) => {
        const n = b.counts[question.key];
        if (!n) return null;
        const avg = b.sums[question.key] / n;
        return { x: PAD.left + index * step + step / 2, y: yFor(avg), avg, date: b.date };
      })
      .filter(Boolean),
  }));

  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Daily average rating for each question">
        {[1, 2, 3, 4, 5].map((rating) => (
          <g key={rating}>
            <line x1={PAD.left} x2={W - PAD.right} y1={yFor(rating)} y2={yFor(rating)} className="gl" />
            <text x={PAD.left - 6} y={yFor(rating) + 3} className="ax" textAnchor="end">
              {rating}
            </text>
          </g>
        ))}

        {series.map(({ question, color, points }) => (
          <g key={question.key}>
            {points.length > 1 && (
              <polyline
                fill="none"
                style={{ stroke: color }}
                strokeWidth="2"
                strokeLinejoin="round"
                points={points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}
              />
            )}
            {points.map((p) => (
              <circle key={p.x} cx={p.x} cy={p.y} r="3" style={{ fill: color }}>
                <title>{`${question.label} · ${p.date.toLocaleDateString()}: ${p.avg.toFixed(1)}`}</title>
              </circle>
            ))}
          </g>
        ))}

        {buckets.map((b, i) =>
          i % labelEvery ? null : (
            <text key={i} x={PAD.left + i * step + step / 2} y={H - 6} className="ax" textAnchor="middle">
              {`${b.date.getDate()}/${b.date.getMonth() + 1}`}
            </text>
          )
        )}
      </svg>
      <div className="legend-row">
        {series.map(({ question, color }) => (
          <span key={question.key}>
            <i style={{ background: color }} />
            {question.label}
          </span>
        ))}
      </div>
    </>
  );
}
