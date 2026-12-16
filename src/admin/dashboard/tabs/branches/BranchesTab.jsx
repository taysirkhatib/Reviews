import { useMemo } from "react";
import Icon from "../../../../ui/Icon";
import { QUESTIONS } from "../../../../core/questions";
import { average, averageScore, formatAverage } from "../../../../core/format";
import BranchCompare from "../../components/BranchCompare";
import StatBoxes, { change, perDay } from "../../components/StatBoxes";
import { isLow, splitOf } from "../../lib/stats";
import "./Branches.css";

// 4.0 and up gold, 3.0–3.9 grey, under 3 red
const toneOf = (score) => (score >= 4 ? "happy" : score >= 3 ? "okay" : "unhappy");

// BRANCHES (owners and admins): every branch side by side in the chosen time.
// On top four boxes (branches, best and lowest average, most customers still to call), then one card per branch
// (its average, how many reviews, happy / okay / unhappy, each service, the change since the period before, who
// to call; "Open" shows the dashboard for that branch), then the sortable table of every number.
// single: the company has one branch (nothing to compare). picked: a branch is chosen in the branch filter, so
// only its reviews are loaded; onShowAll switches the filter back to every branch.
// previous / compare: the period before's reviews and "vs the 30 days before", for the changes.
export default function BranchesTab({ branches = [], reviews = [], previous = null, compare = "", single = false, picked = "", onShowAll, onOpenBranch }) {
  const rows = useMemo(
    () =>
      branches
        .map((branch) => {
          const list = reviews.filter((r) => r.branch_id === branch.id);
          const before = previous ? previous.filter((r) => r.branch_id === branch.id) : null;
          return {
            branch,
            list,
            count: list.length,
            avg: list.length ? averageScore(list) : null,
            before: before && before.length ? averageScore(before) : null,
            split: splitOf(list.map((r) => r.overall)),
            services: QUESTIONS.map((q) => ({ q, avg: list.some((r) => r[q.key]) ? average(list, q.key) : null })),
            toCall: list.filter((r) => isLow(r) && !r.contacted).length,
          };
        })
        .filter((row) => row.count > 0 || row.branch.active)
        .sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1) || b.count - a.count),
    [branches, reviews, previous]
  );

  if (single) {
    return (
      <div className="brc-note">
        <Icon name="store" size={22} />
        <b>There is one branch, so there is nothing to compare yet.</b>
        <span>Add a branch in Settings › Branches and its numbers will show here next to the others.</span>
      </div>
    );
  }
  if (picked) {
    return (
      <div className="brc-note">
        <Icon name="store" size={22} />
        <b>Only {picked} is chosen in the branch filter.</b>
        <span>Comparing needs every branch.</span>
        <button type="button" className="tbtn" onClick={onShowAll}>
          COMPARE ALL BRANCHES
        </button>
      </div>
    );
  }

  const rated = rows.filter((r) => r.avg != null);
  const best = rated[0];
  const lowest = rated.length > 1 ? rated[rated.length - 1] : null;
  const mostToCall = [...rows].sort((a, b) => b.toCall - a.toCall)[0];
  const boxes = [
    {
      key: "branches",
      label: "BRANCHES",
      icon: "store",
      value: rows.length,
      picture: { spark: perDay(reviews) },
      note: `${rated.length} with reviews in this period`,
    },
    {
      key: "best",
      label: "BEST AVERAGE",
      icon: "star",
      tone: "gold",
      value: best ? formatAverage(best.avg) : "–",
      unit: "★",
      picture: { ring: best ? best.avg / 5 : 0 },
      note: best ? best.branch.name : "No reviews yet",
      noteTone: best ? "up" : undefined,
    },
    {
      key: "lowest",
      label: "LOWEST AVERAGE",
      icon: "arrowDown",
      tone: "red",
      value: lowest ? formatAverage(lowest.avg) : "–",
      unit: "★",
      picture: { ring: lowest ? lowest.avg / 5 : 0 },
      note: lowest ? `${lowest.branch.name} · ${(best.avg - lowest.avg).toFixed(1)} ★ behind` : "Needs two branches with reviews",
      noteTone: lowest ? "red" : undefined,
    },
    {
      key: "call",
      label: "MOST TO CALL",
      icon: "phone",
      tone: mostToCall?.toCall ? "red" : undefined,
      value: mostToCall?.toCall || 0,
      picture: { bar: reviews.length ? (mostToCall?.toCall || 0) / Math.max(1, rows.reduce((n, r) => n + r.toCall, 0)) : 0 },
      note: mostToCall?.toCall ? mostToCall.branch.name : "Everyone called back",
      noteTone: mostToCall?.toCall ? "red" : "up",
    },
  ];

  return (
    <div className="brc">
      <StatBoxes label="Branches in numbers" boxes={boxes} />

      <ul className="brc-cards">
        {rows.map((row, index) => {
          const diff = row.avg != null && row.before != null ? change(row.avg, row.before, compare, 1) : null;
          return (
            <li key={row.branch.id} className="brc-card" style={{ "--d": `${Math.min(index, 10) * 0.05}s` }}>
              <div className="brc-card-head">
                <span className="brc-rank" aria-label={row.avg != null ? `Number ${index + 1}` : "No reviews"}>
                  {row.avg != null ? index + 1 : "–"}
                </span>
                <b className="brc-name">{row.branch.name}</b>
                {!row.branch.active && <span className="brc-closed">CLOSED</span>}
                <button type="button" className="lnk brc-open" onClick={() => onOpenBranch(row.branch.id)}>
                  OPEN <Icon name="chevronRight" size={12} />
                </button>
              </div>
              <div className="brc-score">
                <em className={`brc-avg ${row.avg != null ? toneOf(row.avg) : ""}`}>{formatAverage(row.avg)}</em>
                <span className="brc-count">
                  {row.count} {row.count === 1 ? "review" : "reviews"}
                  {diff && <small className={`brc-diff ${diff.noteTone || ""}`}>{diff.note}</small>}
                </span>
              </div>
              {row.count > 0 && (
                <span className="brc-split" aria-hidden="true">
                  {row.split.counts[0] > 0 && <i className="unhappy" style={{ flexGrow: row.split.counts[0] }} />}
                  {row.split.counts[1] > 0 && <i className="okay" style={{ flexGrow: row.split.counts[1] }} />}
                  {row.split.counts[2] > 0 && <i className="happy" style={{ flexGrow: row.split.counts[2] }} />}
                </span>
              )}
              <ul className="brc-svc">
                {row.services.map(({ q, avg }) => (
                  <li key={q.key}>
                    <span>{q.short || q.label}</span>
                    <span className="brc-svc-track">
                      <i className={avg != null ? toneOf(avg) : ""} style={{ width: `${avg != null ? (avg / 5) * 100 : 0}%` }} />
                    </span>
                    <b>{formatAverage(avg)}</b>
                  </li>
                ))}
              </ul>
              <p className={row.toCall ? "brc-call red" : "brc-call"}>
                <Icon name="phone" size={13} />
                {row.toCall ? `${row.toCall} still to call` : "Nobody to call"}
              </p>
            </li>
          );
        })}
      </ul>

      <BranchCompare branches={branches} reviews={reviews} previous={previous} onPick={onOpenBranch} />
    </div>
  );
}
