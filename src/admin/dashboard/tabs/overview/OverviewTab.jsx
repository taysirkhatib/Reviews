import { useState } from "react";
import { QUESTIONS } from "../../../../config/questions";
import { average, formatAverage, percent } from "../../../../core/format";
import BranchCompare from "../../components/BranchCompare";
import CommentsTable from "../../components/CommentsTable";
import KpiCards from "../../components/KpiCards";
import QuestionTrends from "../../components/charts/QuestionTrends";
import SpreadBars from "../../components/charts/SpreadBars";
import TrendChart from "../../components/charts/TrendChart";

const LATEST_COMMENTS = 5;
const TREND_VIEWS = [
  ["overall", "Overall"],
  ["service", "By service"],
];

// OVERVIEW: KPIs, rating trend (overall, or one line per service), spread, each service's average and
// % satisfied, and the latest comments (SEE ALL opens Reviews filtered to reviews with a comment).
// compareBranches: the branches to compare side by side (all-branches view only), else null.
export default function OverviewTab({
  reviews,
  range,
  comments,
  pending,
  followUpCount,
  onOpenFollowUp,
  onOpenComments,
  compareBranches,
  onPickBranch,
}) {
  const [trendBy, setTrendBy] = useState("overall");

  return (
    <>
      <KpiCards reviews={reviews} pending={pending} followUpCount={followUpCount} onOpenFollowUp={onOpenFollowUp} />
      {compareBranches && <BranchCompare branches={compareBranches} reviews={reviews} onPick={onPickBranch} />}
      <div className="grid">
        <section className="panel trend">
          <div className="panel-head">
            <h3>RATING TREND</h3>
            <div className="chips" role="group" aria-label="Show the trend for">
              {TREND_VIEWS.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={trendBy === value ? "chip active" : "chip"}
                  onClick={() => setTrendBy(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          {trendBy === "overall" ? (
            <TrendChart reviews={reviews} range={range} />
          ) : (
            <QuestionTrends reviews={reviews} range={range} />
          )}
        </section>

        <section className="panel">
          <h3>RATING SPREAD</h3>
          <SpreadBars values={reviews.map((r) => r.overall)} />
        </section>

        <section className="panel">
          <h3>BY CATEGORY</h3>
          {QUESTIONS.map((question) => {
            const values = reviews.map((r) => r[question.key]).filter(Boolean);
            const value = average(reviews, question.key);
            return (
              <div className="cat" key={question.key}>
                <div>
                  <span>
                    {question.label}
                    {values.length > 0 && (
                      <small className="cat-sat">
                        {" "}
                        · {percent(values.filter((v) => v >= 4).length, values.length)}% satisfied
                      </small>
                    )}
                  </span>
                  <b>{formatAverage(value)} / 5</b>
                </div>
                <div className="track">
                  <i style={{ width: `${(value / 5) * 100}%` }} />
                </div>
              </div>
            );
          })}
        </section>

        <section className="panel full">
          <div className="panel-head">
            <h3>LATEST COMMENTS</h3>
            {comments.length > LATEST_COMMENTS && (
              <button className="tbtn" onClick={onOpenComments}>SEE ALL ({comments.length})</button>
            )}
          </div>
          {comments.length === 0 ? (
            <p className="msg">No comments in this period yet.</p>
          ) : (
            <CommentsTable rows={comments.slice(0, LATEST_COMMENTS)} />
          )}
        </section>
      </div>
    </>
  );
}
