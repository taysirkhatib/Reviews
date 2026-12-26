import { useId, useMemo, useState } from "react";
import { QUESTIONS } from "../../../../core/questions";
import { formatAverage } from "../../../../core/format";
import { colorOf } from "../../lib/stats";
import { avgOf, dayGroups, questionAnswered, questionAvg } from "../../lib/summary";
import { chartDays } from "../../lib/timeFilter";

const W = 800;
const X0 = 34; // plot left (after the 1–5 axis)
const X1 = 742; // plot right (the service names go after it)
const Y0 = 10; // 5 ★
const Y1 = 190; // 1 ★
const STRIP = 64; // reviews-per-day strip height
const BASE = 46; // its baseline

const yOf = (rating) => Y1 - ((rating - 1) / 4) * (Y1 - Y0);
const dayText = (date) => date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });

// "M… L…" lines through the points, broken where a day has no value; plus the area under them (overall), and
// the days that stand alone (no value the day before or after), which a line can't show, as dots.
function paths(points) {
  const runs = [];
  let run = [];
  points.forEach((p) => {
    if (p) run.push(p);
    else if (run.length) {
      runs.push(run);
      run = [];
    }
  });
  if (run.length) runs.push(run);
  const line = runs.map((r) => r.map(([x, y], k) => `${k ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ")).join(" ");
  const area = runs
    .filter((r) => r.length > 1)
    .map((r) => `${r.map(([x, y], k) => `${k ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ")} L${r[r.length - 1][0].toFixed(1)} ${Y1} L${r[0][0].toFixed(1)} ${Y1} Z`)
    .join(" ");
  const dots = runs.filter((r) => r.length === 1).map((r) => r[0]);
  return { line, area, dots };
}

// Moves labels apart (at least `gap` px) while keeping them near their wanted y.
function spread(labels, gap = 13) {
  const sorted = [...labels].sort((a, b) => a.y - b.y);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].y - sorted[i - 1].y < gap) sorted[i].y = sorted[i - 1].y + gap;
  }
  const over = sorted.length ? sorted[sorted.length - 1].y - (Y1 + 4) : 0;
  if (over > 0) sorted.forEach((l) => (l.y -= over));
  return labels;
}

// RATING TREND (Overview): Overall (the day's average, with a soft area) or By service (one line per
// question, named at its end). Hovering shows that day's numbers in the corner. Reviews per day sit in their
// own strip underneath, so the chart has a single 1–5 scale.
// stats: the period's totals (lib/summary.js). periodLabel: "Last 30 days" etc., shown in the corner while not hovering.
export default function RatingTrend({ stats, range, periodLabel }) {
  const [by, setBy] = useState("overall");
  const [hover, setHover] = useState(-1);
  const gradient = useId().replace(/:/g, "");
  const days = useMemo(() => dayGroups(stats, chartDays(stats.oldest, range)), [stats, range]);
  const all = stats.all;

  const step = (X1 - X0) / Math.max(1, days.length);
  const xOf = (i) => X0 + i * step + step / 2;
  const maxCount = Math.max(1, ...days.map((d) => d.g.n));

  const overall = days.map((d, i) => (d.g.n ? [xOf(i), yOf(avgOf(d.g))] : null));
  const services = QUESTIONS.map((q) => {
    const values = days.map((d) => (questionAnswered(d.g, q.key) ? questionAvg(d.g, q.key) : null));
    return {
      q,
      color: colorOf(q.key),
      values,
      avg: questionAvg(all, q.key),
      points: values.map((v, i) => (v == null ? null : [xOf(i), yOf(v)])),
    };
  });
  const endLabels = spread(
    services
      .map((s) => {
        const last = [...s.points].reverse().find(Boolean);
        return last && { s, y: last[1] + 4 };
      })
      .filter(Boolean)
  );

  const labelEvery = Math.max(1, Math.ceil(days.length / 6));
  const hovered = days[hover];

  let tipDate = periodLabel;
  // (no-break spaces: on a phone it breaks at the dot only)
  const totals = (g) => `${formatAverage(avgOf(g))}\u00a0avg · ${g.n}\u00a0${g.n === 1 ? "review" : "reviews"}`;
  let tipText = totals(all);
  if (hovered) {
    tipDate = dayText(hovered.date);
    if (!hovered.g.n) tipText = "No reviews";
    else if (by === "overall") tipText = totals(hovered.g);
    else tipText = services.map((s) => `${s.q.short || s.q.label} ${s.values[hover] == null ? "–" : s.values[hover].toFixed(1)}`).join(" · ");
  }

  function onMove(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * W;
    const i = Math.floor((x - X0) / step);
    setHover(i >= 0 && i < days.length ? i : -1);
  }

  const overallPaths = paths(overall);
  const hoverDots = hovered
    ? by === "overall"
      ? overall[hover] ? [{ y: overall[hover][1], color: "var(--accent)" }] : []
      : services.filter((s) => s.points[hover]).map((s) => ({ y: s.points[hover][1], color: s.color }))
    : [];

  return (
    <section className="panel trend spot">
      <div className="trend-head">
        <div className="trend-title">
          <div>
            <h3>Rating trend</h3>
            <p className="panel-sub">{by === "overall" ? "Per day, out of 5 · reviews per day underneath" : "Each service per day, out of 5"}</p>
          </div>
          <div className="seg-group" role="group" aria-label="Show the trend for">
            {[
              ["overall", "Overall"],
              ["service", "By service"],
            ].map(([value, label]) => (
              <button key={value} type="button" className="seg-btn" aria-pressed={by === value} onClick={() => setBy(value)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="trend-tip" aria-live="polite">
          <span>{tipDate}</span>
          <b>{tipText}</b>
        </div>
      </div>

      <div className="trend-plot" onPointerMove={onMove} onPointerLeave={() => setHover(-1)}>
        {by === "service" && (
          <div className="trend-legend">
            {services.map((s) => (
              <span key={s.q.key}>
                <i style={{ background: s.color }} />
                {s.q.short || s.q.label} · avg {formatAverage(s.avg)}
              </span>
            ))}
          </div>
        )}
        <svg
          viewBox={`0 0 ${W} 200`}
          role="img"
          aria-label={
            by === "overall"
              ? `Average rating per day, ${periodLabel}: ${formatAverage(avgOf(all))} overall`
              : `Average per day for each service: ${services.map((s) => `${s.q.label} ${formatAverage(s.avg)}`).join(", ")}`
          }
        >
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" className="trend-fill-top" />
              <stop offset="1" className="trend-fill-bottom" />
            </linearGradient>
          </defs>
          {[5, 4, 3, 2, 1].map((v) => (
            <g key={v}>
              <line x1={X0 - 4} x2={X1} y1={yOf(v)} y2={yOf(v)} className="gl" />
              <text x="0" y={yOf(v) + 4} className="ax">
                {v}
              </text>
            </g>
          ))}
          {by === "overall" ? (
            <>
              <path d={overallPaths.area} fill={`url(#${gradient})`} />
              <path d={overallPaths.line} className="trend-line" />
              {overallPaths.dots.map(([x, y]) => (
                <circle key={x} cx={x} cy={y} r="3" style={{ fill: "var(--accent)" }} />
              ))}
            </>
          ) : (
            services.map((s) => {
              const { line, dots } = paths(s.points);
              return (
                <g key={s.q.key}>
                  <path d={line} className="trend-svc" style={{ stroke: s.color }} />
                  {dots.map(([x, y]) => (
                    <circle key={x} cx={x} cy={y} r="3" style={{ fill: s.color }} />
                  ))}
                </g>
              );
            })
          )}
          {by === "service" &&
            endLabels.map(({ s, y }) => (
              <text key={s.q.key} x={X1 + 8} y={y} className="trend-end">
                {s.q.short || s.q.label}
              </text>
            ))}
          {hovered && (
            <>
              <line x1={xOf(hover)} x2={xOf(hover)} y1={Y0} y2={Y1} className="trend-cross" />
              {hoverDots.map((d, k) => (
                <circle key={k} cx={xOf(hover)} cy={d.y} r="5" className="trend-dot" style={{ fill: d.color }} />
              ))}
            </>
          )}
        </svg>
        <svg viewBox={`0 0 ${W} ${STRIP}`} className="trend-strip" role="img" aria-label={`Reviews per day, ${all.n} in all`}>
          {days.map((d, i) => {
            const h = (d.g.n / maxCount) * (BASE - 6);
            const width = Math.min(14, step * 0.6);
            return (
              <rect
                key={i}
                x={xOf(i) - width / 2}
                y={BASE - h}
                width={width}
                height={h}
                rx={Math.min(3, width / 2)}
                className={i === hover ? "strip-bar on" : "strip-bar"}
              />
            );
          })}
          <line x1={X0 - 4} x2={X1} y1={BASE} y2={BASE} className="gl" />
          {days.map((d, i) =>
            i % labelEvery && i !== days.length - 1 ? null : (
              <text key={i} x={xOf(i)} y={STRIP - 2} className="ax" textAnchor="middle">
                {d.date.toLocaleDateString([], { month: "short", day: "numeric" })}
              </text>
            )
          )}
        </svg>
      </div>
    </section>
  );
}
