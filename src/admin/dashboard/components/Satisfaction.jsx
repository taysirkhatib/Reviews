import { useState } from "react";
import { QUESTIONS } from "../../../core/questions";
import { formatAverage } from "../../../core/format";
import { changeOf } from "../lib/stats";
import { questionAvg, questionSplit } from "../lib/summary";

export const MOODS = [
  { key: "unhappy", label: "Unhappy", stars: "1–2★" },
  { key: "okay", label: "Okay", stars: "3★" },
  { key: "happy", label: "Happy", stars: "4–5★" },
];

// One bar split into unhappy / okay / happy (2px gaps between parts). onTip(text) on hover, if given.
export function MoodBar({ split, name, onTip, small = false }) {
  const parts = MOODS.map((m, i) => ({ ...m, n: split.counts[i], pct: split.pct[i] })).filter((p) => p.n > 0);
  return (
    <div className={small ? "mood-bar small" : "mood-bar"}>
      {parts.map((p, i) => (
        <span
          key={p.key}
          className={`mood ${p.key}`}
          style={{ flexGrow: p.n }}
          title={small ? `${p.label}: ${p.pct}%` : undefined}
          onPointerEnter={onTip ? () => onTip(`${name}: ${p.n} ${p.n === 1 ? "customer was" : "customers were"} ${p.label.toLowerCase()} (${p.stars}), ${p.pct}%`) : undefined}
          onPointerLeave={onTip ? () => onTip("") : undefined}
          data-first={i === 0 || undefined}
          data-last={i === parts.length - 1 || undefined}
        >
          {!small && p.pct >= 9 && `${p.pct}%`}
        </span>
      ))}
    </div>
  );
}

// SATISFACTION BY SERVICE (Overview): each service's answers as unhappy / okay / happy, best first, with the
// happy share big and its change since the period before. stats / previous: the totals of the period and of
// the period before (lib/summary.js; previous may be null). onSeeLow(key): open Reviews showing that service's
// low ratings.
export default function Satisfaction({ stats, previous, onSeeLow }) {
  const [tip, setTip] = useState("");
  const rows = QUESTIONS.map((q) => {
    const split = questionSplit(stats.all, q.key);
    const before = previous && questionSplit(previous.all, q.key);
    return {
      q,
      split,
      avg: questionAvg(stats.all, q.key),
      change: before && before.n ? changeOf(split.pct[2], before.pct[2], { unit: " pts" }) : null,
    };
  })
    .filter((r) => r.split.n > 0)
    .sort((a, b) => b.split.pct[2] - a.split.pct[2] || b.avg - a.avg);

  if (!rows.length) return null;
  const weakest = [...rows].sort((a, b) => b.split.pct[0] - a.split.pct[0] || a.avg - b.avg)[0];
  const pts = (c) => c && c.text.replace(/ 1 pts$/, " 1 pt");

  return (
    <section className="panel satisfaction spot">
      <div className="panel-head">
        <div>
          <h3>Satisfaction by service</h3>
          <p className="panel-sub">How each service was rated, best first</p>
        </div>
        <div className="mood-key" aria-hidden="true">
          {MOODS.map((m) => (
            <span key={m.key}>
              <i className={`mood ${m.key}`} />
              {m.label} {m.stars}
            </span>
          ))}
        </div>
      </div>
      <div className="sat-rows">
        {rows.map((row, i) => (
          <div className="sat-row" key={row.q.key}>
            <span className="sat-rank">{i + 1}</span>
            <div className="sat-name">
              <b>
                {row.q.label}
                {i === 0 && rows.length > 1 && <span className="tag-best">BEST</span>}
              </b>
              <small>
                avg {formatAverage(row.avg)} / 5 · {row.split.n} {row.split.n === 1 ? "answer" : "answers"}
              </small>
            </div>
            <MoodBar split={row.split} name={row.q.label} onTip={setTip} />
            <div className="sat-happy">
              <b>{row.split.pct[2]}%</b>
              {row.change && <em className={`chg ${row.change.tone}`}>{pts(row.change)}</em>}
            </div>
          </div>
        ))}
      </div>
      <div className="sat-foot">
        <span className="muted">{tip || "Hover a bar to see how many customers it is."}</span>
        {onSeeLow && weakest.split.counts[0] + weakest.split.counts[1] > 0 && (
          <button type="button" className="see-all" onClick={() => onSeeLow(weakest.q.key)}>
            See {weakest.q.short || weakest.q.label}'s low reviews →
          </button>
        )}
      </div>
    </section>
  );
}
