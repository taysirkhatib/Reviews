import { useMemo } from "react";
import Icon from "../../../ui/Icon";
import { averageScore, formatAverage, percent } from "../../../core/format";
import useCountUp from "../hooks/useCountUp";
import { changeOf, dailyBuckets, isLow } from "../lib/stats";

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

function Kpi({ label, icon, value, format, change, compare, fallback, spark, onClick, alert }) {
  const shown = useCountUp(value);
  const body = (
    <>
      <div className="kpi-head">
        <span>{label}</span>
        <Icon name={icon} size={18} />
      </div>
      <div className="kpi-main">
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
// change since the period before (previous: its reviews, or null) and a small line of the days in between.
// pending / followUpCount: customers still to contact / all low ratings. Tapping that card opens Follow-up.
export default function KpiCards({ reviews, previous, range, compare, pending, followUpCount, onOpenFollowUp }) {
  const days = useMemo(() => dailyBuckets(reviews, range), [reviews, range]);
  const total = reviews.length;
  const satisfied = reviews.filter((r) => r.overall >= 4).length;
  const avg = averageScore(reviews);
  const happyPct = percent(satisfied, total);

  // no comparison when the period before had no reviews (e.g. the shop opened since)
  const before = previous && previous.length > 0 && {
    total: previous.length,
    avg: previous.length ? averageScore(previous) : null,
    happy: previous.length ? percent(previous.filter((r) => r.overall >= 4).length, previous.length) : null,
    low: previous.filter(isLow).length,
  };
  const totalChange =
    before && before.total ? changeOf(((total - before.total) / before.total) * 100, 0, { unit: "%" }) : null;

  return (
    <div className="kpis">
      <Kpi
        label="TOTAL REVIEWS"
        icon="comments"
        value={total}
        format={(v) => Math.round(v)}
        change={totalChange}
        compare={compare}
        fallback="in this period"
        spark={days.map((d) => d.list.length)}
      />
      <Kpi
        label="AVERAGE RATING"
        icon="star"
        value={avg}
        format={(v) => formatAverage(v) || "–"}
        change={before && changeOf(Number(avg.toFixed(1)), before.avg && Number(before.avg.toFixed(1)), { digits: 1 })}
        compare={compare}
        fallback="out of 5"
        spark={days.map((d) => (d.list.length ? averageScore(d.list) : null))}
      />
      <Kpi
        label="SATISFIED"
        icon="happy"
        value={happyPct}
        format={(v) => `${Math.round(v)}%`}
        change={before && changeOf(happyPct, before.happy, { unit: " pts" })}
        compare={compare}
        fallback={`${satisfied} reviews rated 4–5 ★`}
        spark={days.map((d) => (d.list.length ? percent(d.list.filter((r) => r.overall >= 4).length, d.list.length) : null))}
      />
      <Kpi
        label="TO FOLLOW UP"
        icon="phone"
        value={pending}
        format={(v) => Math.round(v)}
        change={before && changeOf(followUpCount, before.low, { upIsGood: false })}
        compare={`${before && Math.abs(followUpCount - before.low) === 1 ? "low rating" : "low ratings"} ${compare}`}
        fallback={`${pending ? "still to call" : "all contacted"} · ${followUpCount} ${followUpCount === 1 ? "low rating" : "low ratings"}`}
        spark={days.map((d) => d.list.filter(isLow).length)}
        onClick={onOpenFollowUp}
        alert={pending > 0}
      />
    </div>
  );
}
