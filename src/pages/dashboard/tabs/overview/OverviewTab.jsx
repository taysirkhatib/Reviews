import { QUESTIONS } from "../../../../config/questions";
import { average, formatAverage } from "../../../../shared/lib/format";
import CommentsTable from "../../components/CommentsTable";
import KpiCards from "../../components/KpiCards";
import SpreadBars from "../../components/charts/SpreadBars";
import TrendChart from "../../components/charts/TrendChart";

const LATEST_COMMENTS = 5;

export default function OverviewTab({ reviews, range, comments, pending, followUpCount, onOpenFollowUp, onOpenComments }) {
  return (
    <>
      <KpiCards reviews={reviews} pending={pending} followUpCount={followUpCount} onOpenFollowUp={onOpenFollowUp} />
      <div className="grid">
        <section className="panel trend">
          <h3>RATING TREND</h3>
          <TrendChart reviews={reviews} range={range} />
        </section>

        <section className="panel">
          <h3>RATING SPREAD</h3>
          <SpreadBars values={reviews.map((r) => r.overall)} />
        </section>

        <section className="panel">
          <h3>BY CATEGORY</h3>
          {QUESTIONS.map((question) => {
            const value = average(reviews, question.key);
            return (
              <div className="cat" key={question.key}>
                <div>
                  <span>{question.label}</span>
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
