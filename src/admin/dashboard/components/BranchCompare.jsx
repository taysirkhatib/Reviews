import { useMemo } from "react";
import { averageScore, formatAverage, percent } from "../../../core/format";

// BY BRANCH (Overview, while showing every branch): each branch's average, reviews and % satisfied in the
// chosen time, best first. Tapping a branch shows only its reviews.
export default function BranchCompare({ branches, reviews, onPick }) {
  const rows = useMemo(() => {
    const byBranch = new Map(branches.map((b) => [b.id, []]));
    reviews.forEach((review) => byBranch.get(review.branch_id)?.push(review));
    return branches
      .map((branch) => {
        const list = byBranch.get(branch.id);
        return {
          branch,
          count: list.length,
          avg: averageScore(list),
          satisfied: percent(list.filter((r) => r.overall >= 4).length, list.length),
        };
      })
      .filter((row) => row.count > 0 || row.branch.active)
      .sort((a, b) => (b.count > 0) - (a.count > 0) || b.avg - a.avg || b.count - a.count);
  }, [branches, reviews]);

  return (
    <section className="panel full by-branch">
      <div className="panel-head">
        <h3>BY BRANCH</h3>
        <span className="legend">Tap a branch to see only its reviews</span>
      </div>
      <div className="br-rows">
        {rows.map(({ branch, count, avg, satisfied }) => (
          <button type="button" className="br-row" key={branch.id} onClick={() => onPick(branch.id)}>
            <span className="br-name">
              {branch.name}
              {!branch.active && <small> · closed</small>}
            </span>
            <span className="track br-track">
              <i style={{ width: `${(avg / 5) * 100}%` }} />
            </span>
            <b className="br-avg">{count ? formatAverage(avg) : "–"}</b>
            <span className="br-meta">
              {count ? `${count} ${count === 1 ? "review" : "reviews"} · ${satisfied}% satisfied` : "No reviews yet"}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
