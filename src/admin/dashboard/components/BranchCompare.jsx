import { useMemo, useState } from "react";
import { QUESTIONS } from "../../../core/questions";
import { average, averageScore, formatAverage } from "../../../core/format";
import { changeOf, isLow, splitOf } from "../lib/stats";
import { MoodBar } from "./Satisfaction";

// COMPARE BRANCHES (Overview, while showing every branch): every branch side by side in the chosen time:
// reviews, average, how happy, each service, the change since the period before and customers still to call.
// The best and lowest in each column are marked; headers sort; a row shows only that branch.
// previous: the period before's reviews (or null).
export default function BranchCompare({ branches, reviews, previous, onPick }) {
  const [sort, setSort] = useState({ key: "avg", dir: -1 });

  const rows = useMemo(() => {
    return branches
      .map((branch) => {
        const list = reviews.filter((r) => r.branch_id === branch.id);
        const before = previous ? previous.filter((r) => r.branch_id === branch.id) : null;
        const avg = list.length ? averageScore(list) : null;
        const split = splitOf(list.map((r) => r.overall));
        return {
          branch,
          count: list.length,
          avg,
          split,
          happy: list.length ? split.pct[2] : null,
          svc: QUESTIONS.map((q) => (list.some((r) => r[q.key]) ? average(list, q.key) : null)),
          change: before && before.length && avg != null ? changeOf(Number(avg.toFixed(1)), Number(averageScore(before).toFixed(1)), { digits: 1 }) : null,
          changeValue: before && before.length && avg != null ? avg - averageScore(before) : null,
          toCall: list.filter((r) => isLow(r) && !r.contacted).length,
        };
      })
      .filter((row) => row.count > 0 || row.branch.active);
  }, [branches, reviews, previous]);

  const columns = [
    { key: "count", label: "REVIEWS", get: (r) => r.count },
    { key: "avg", label: "AVERAGE", get: (r) => r.avg },
    { key: "happy", label: "SATISFACTION", get: (r) => r.happy },
    ...QUESTIONS.map((q, i) => ({ key: `q${i}`, label: (q.short || q.label).toUpperCase(), get: (r) => r.svc[i], svc: i })),
    { key: "change", label: "CHANGE", get: (r) => r.changeValue },
    { key: "toCall", label: "TO CALL", get: (r) => r.toCall },
  ];
  const column = columns.find((c) => c.key === sort.key) || columns[1];
  const sorted = [...rows].sort((a, b) => {
    const x = column.get(a);
    const y = column.get(b);
    if (x == null) return 1;
    if (y == null) return -1;
    return (x - y) * sort.dir || (b.avg || 0) - (a.avg || 0);
  });
  const rankOf = new Map(
    [...rows].filter((r) => r.avg != null).sort((a, b) => b.avg - a.avg).map((r, i) => [r.branch.id, i + 1])
  );

  // best / lowest in a score column (only when they differ)
  const extremes = (get) => {
    const values = rows.map(get).filter((v) => v != null).map((v) => Number(v.toFixed(1)));
    if (values.length < 2) return [null, null];
    const hi = Math.max(...values);
    const lo = Math.min(...values);
    return hi === lo ? [null, null] : [hi, lo];
  };
  const markOf = (value, [hi, lo]) => {
    if (value == null) return "";
    const v = Number(value.toFixed(1));
    return v === hi ? "best" : v === lo ? "worst" : "";
  };
  const avgMarks = extremes((r) => r.avg);
  const svcMarks = QUESTIONS.map((q, i) => extremes((r) => r.svc[i]));

  // A plain note about the branch that needs attention most: the lowest average, with its weakest service.
  const scored = rows.filter((r) => r.avg != null);
  let note = null;
  if (scored.length > 1) {
    const worst = [...scored].sort((a, b) => a.avg - b.avg)[0];
    const best = [...scored].sort((a, b) => b.avg - a.avg)[0];
    const weakAt = QUESTIONS.map((q, i) => ({ q, i, v: worst.svc[i] }))
      .filter((x) => x.v != null)
      .sort((a, b) => a.v - b.v)[0];
    if (weakAt && best.avg - worst.avg >= 0.3) {
      const top = scored.map((r) => ({ r, v: r.svc[weakAt.i] })).filter((x) => x.v != null).sort((a, b) => b.v - a.v)[0];
      const mostCalls = Math.max(...scored.map((r) => r.toCall));
      note = (
        <>
          <b>{worst.branch.name} needs attention:</b> the lowest average ({formatAverage(worst.avg)}), with{" "}
          {weakAt.q.short || weakAt.q.label} at {formatAverage(weakAt.v)}
          {top && top.r !== worst && ` (${top.r.branch.name} has ${formatAverage(top.v)})`}
          {worst.toCall === mostCalls && worst.toCall > 0 && `, and the most customers to call (${worst.toCall})`}.
        </>
      );
    }
  }

  const all = {
    count: reviews.length,
    avg: averageScore(reviews),
    split: splitOf(reviews.map((r) => r.overall)),
    svc: QUESTIONS.map((q) => average(reviews, q.key)),
    toCall: rows.reduce((t, r) => t + r.toCall, 0),
  };
  const cols = `minmax(150px,1.4fr) 70px 110px minmax(150px,1.3fr) ${QUESTIONS.map(() => "64px").join(" ")} 70px 70px`;

  return (
    <section className="panel full compare spot">
      <div className="panel-head">
        <div>
          <h3>Compare branches</h3>
          <p className="panel-sub">Click a column to sort; click a branch to see only its reviews.</p>
        </div>
        <div className="mark-key" aria-hidden="true">
          <span>
            <em className="score best">4.0</em>best in column
          </span>
          <span>
            <em className="score worst">3.0</em>lowest
          </span>
        </div>
      </div>
      <div className="cmp-scroll">
        <div className="cmp" role="table" aria-label="Branches compared" style={{ "--cols": cols }}>
          <div className="cmp-row cmp-head" role="row">
            <span role="columnheader">BRANCH</span>
            {columns.map((c) => (
              <button
                key={c.key}
                type="button"
                role="columnheader"
                aria-sort={sort.key === c.key ? (sort.dir < 0 ? "descending" : "ascending") : "none"}
                className={sort.key === c.key ? "on" : undefined}
                onClick={() => setSort((s) => ({ key: c.key, dir: s.key === c.key ? -s.dir : -1 }))}
              >
                {c.label}
                <span aria-hidden="true">{sort.key === c.key ? (sort.dir < 0 ? " ↓" : " ↑") : ""}</span>
              </button>
            ))}
          </div>
          {sorted.map((row) => {
            const rank = rankOf.get(row.branch.id);
            return (
              <div className="cmp-row pickable" role="row" key={row.branch.id} onClick={() => onPick(row.branch.id)}>
                <span className="cmp-name" role="cell">
                  <i className={rank === 1 ? "rank first" : "rank"} aria-hidden="true">{rank || "–"}</i>
                  <button
                    type="button"
                    className="cmp-pick"
                    title="Show only this branch"
                    onClick={(event) => {
                      event.stopPropagation();
                      onPick(row.branch.id);
                    }}
                  >
                    {row.branch.name}
                    <span className="sr-only">, show only this branch</span>
                  </button>
                  {!row.branch.active && <small> · closed</small>}
                  {rank === 1 && scored.length > 1 && <span className="tag-best">BEST</span>}
                </span>
                <span role="cell" className="num">{row.count}</span>
                <span role="cell" className="cmp-avg">
                  <span className="mini-track">
                    <i style={{ width: `${((row.avg || 0) / 5) * 100}%` }} />
                  </span>
                  <em className={`score ${markOf(row.avg, avgMarks)}`}>{formatAverage(row.avg)}</em>
                </span>
                <span role="cell" className="cmp-split">
                  {row.count ? <MoodBar split={row.split} small /> : <span className="muted">No reviews</span>}
                  <b>{row.happy == null ? "–" : `${row.happy}%`}</b>
                </span>
                {row.svc.map((v, i) => (
                  <span role="cell" key={i} className="center">
                    <em className={`score ${markOf(v, svcMarks[i])}`}>{formatAverage(v)}</em>
                  </span>
                ))}
                <span role="cell" className={`num chg ${row.change ? row.change.tone : ""}`}>{row.change ? row.change.text : "–"}</span>
                <span role="cell" className="num">
                  {row.toCall ? <em className="call-count">{row.toCall}</em> : <span className="muted">0</span>}
                </span>
              </div>
            );
          })}
          <div className="cmp-row cmp-total" role="row">
            <span role="cell">All branches</span>
            <span role="cell" className="num">{all.count}</span>
            <span role="cell" className="num">{formatAverage(all.avg)}</span>
            <span role="cell">{all.count ? `${all.split.pct[2]}% happy` : "–"}</span>
            {all.svc.map((v, i) => (
              <span role="cell" key={i} className="center">{formatAverage(v)}</span>
            ))}
            <span role="cell" />
            <span role="cell" className="num">{all.toCall}</span>
          </div>
        </div>
      </div>
      {note && <p className="cmp-note">{note}</p>}
    </section>
  );
}
