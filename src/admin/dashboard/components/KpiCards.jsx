import { useMemo } from "react";
import { formatAverage, percent } from "../../../core/format";
import useCountUp from "../hooks/useCountUp";
import { changeOf } from "../lib/stats";
import { avgOf, dayGroups } from "../lib/summary";
import { chartDays } from "../lib/timeFilter";

const W = 110;
const H = 36;

// A small trend line (and soft area under it) through the days that have a value.
function Sparkline({ values }) {
  const points = values.map((v, i) => (v == null ? null : [i, v])).filter(Boolean);
  if (points.length < 2) return <svg className="kpi-spark" width={W} height={H} aria-hidden="true" />;
  const xs = values.length - 1 || 1;
  const vs = points.map(([, v]) => v);
  const lo = Math.min(...vs);
  const hi = Math.max(...vs);
  const x = (i) => (i / xs) * (W - 4) + 2;
  const y = (v) => (hi === lo ? H / 2 : H - 3 - ((v - lo) / (hi - lo)) * (H - 8));
  const line = points.map(([i, v], k) => `${k ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const area = `${line} L${x(points[points.length - 1][0]).toFixed(1)} ${H} L${x(points[0][0]).toFixed(1)} ${H} Z`;
  return (
    <svg className="kpi-spark" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <path d={area} className="kpi-spark-area" />
      <path d={line} className="kpi-spark-line" />
    </svg>
  );
}

function Kpi({ label, value, format, change, compare, fallback, spark, onClick, alert }) {
  const shown = useCountUp(value);
  const body = (
    <>
      <div className="kpi-head">
        <span>{label}</span>
      </div>
      <div className={String(format(value)).length > 3 ? "kpi-main wide" : "kpi-main"}>
        <b>{format(shown)}</b>
        <Sparkline values={spark} />
      </div>
      <small className="kpi-foot">
        {change ? (
          <>
            <em className={`chg ${change.tone}`}>{change.text}</em> {compare}
          </>
        ) : (
          fallback
        )}
      </small>
    </>
  );
  const classes = ["kpi", "spot", onClick && "kpi-link", alert && "alert"].filter(Boolean).join(" ");
  return onClick ? (
    <button type="button" className={classes} onClick={onClick}>
      {body}
    </button>
  ) : (
    <div className={classes}>{body}</div>
  );
}

// KPI CARDS: total reviews, average rating, % satisfied, customers still to call. Each counts up, shows the
// change since the period before and a small line of the days in between.
// stats / previous: the totals of the period and of the period before (lib/summary.js; previous may be null).
// Tapping the last card opens Follow-up.
export default function KpiCards({ stats, previous, range, compare, onOpenFollowUp }) {
  const days = useMemo(() => dayGroups(stats, chartDays(stats.oldest, range)), [stats, range]);
  const all = stats.all;
  const total = all.n;
  const satisfied = all.satisfied;
  const avg = avgOf(all);
  const happyPct = percent(satisfied, total);
  const pending = all.pending;
  const followUpCount = all.low;

  // no comparison when the period before had no reviews (e.g. the shop opened since)
  const was = previous?.all;
  const before = was && was.n > 0 && {
    total: was.n,
    avg: avgOf(was),
    happy: percent(was.satisfied, was.n),
    low: was.low,
  };
  const totalChange =
    before && before.total ? changeOf(((total - before.total) / before.total) * 100, 0, { unit: "%" }) : null;

  return (
    <div className="kpis">
      <Kpi
        label="TOTAL REVIEWS"
        value={total}
        format={(v) => Math.round(v)}
        change={totalChange}
        compare={compare}
        fallback="in this period"
        spark={days.map((d) => d.g.n)}
      />
      <Kpi
        label="AVERAGE RATING"
        value={avg}
        format={(v) => formatAverage(v) || "–"}
        change={before && changeOf(Number(avg.toFixed(1)), before.avg && Number(before.avg.toFixed(1)), { digits: 1 })}
        compare={compare}
        fallback="out of 5"
        spark={days.map((d) => (d.g.n ? avgOf(d.g) : null))}
      />
      <Kpi
        label="SATISFIED"
        value={happyPct}
        format={(v) => `${Math.round(v)}%`}
        change={before && changeOf(happyPct, before.happy, { unit: " pts" })}
        compare={compare}
        fallback={`${satisfied} reviews rated 4–5 ★`}
        spark={days.map((d) => (d.g.n ? percent(d.g.satisfied, d.g.n) : null))}
      />
      <Kpi
        label="TO FOLLOW UP"
        value={pending}
        format={(v) => Math.round(v)}
        change={before && changeOf(followUpCount, before.low, { upIsGood: false })}
        compare={`${before && Math.abs(followUpCount - before.low) === 1 ? "low rating" : "low ratings"} ${compare}`}
        fallback={`${pending ? "still to call" : "all contacted"} · ${followUpCount} ${followUpCount === 1 ? "low rating" : "low ratings"}`}
        spark={days.map((d) => d.g.low)}
        onClick={onOpenFollowUp}
        alert={pending > 0}
      />
    </div>
  );
}
