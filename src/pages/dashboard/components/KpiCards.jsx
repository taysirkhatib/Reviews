import StarRow from "../../../shared/components/StarRow";
import { average, formatAverage, percent } from "../../../shared/lib/format";

// pending / followUpCount: customers still to contact / all in Follow-up. Tapping that card opens Follow-up.
export default function KpiCards({ reviews, pending, followUpCount, onOpenFollowUp }) {
  const total = reviews.length;
  const satisfied = reviews.filter((r) => r.overall >= 4).length;
  const averageRating = average(reviews, "overall");

  return (
    <div className="kpis">
      <div className="kpi">
        <span>TOTAL REVIEWS</span>
        <b>{total}</b>
        <small>in this period</small>
      </div>
      <div className="kpi">
        <span>AVERAGE RATING</span>
        <b>{formatAverage(averageRating)}</b>
        <small>
          <StarRow value={Math.round(averageRating)} />
        </small>
      </div>
      <div className="kpi">
        <span>SATISFIED</span>
        <b>{percent(satisfied, total)}%</b>
        <small>{satisfied} reviews rated 4–5 ★</small>
      </div>
      <button type="button" className={pending ? "kpi kpi-link alert" : "kpi kpi-link"} onClick={onOpenFollowUp}>
        <span>TO FOLLOW UP</span>
        <b>{pending}</b>
        <small>
          {pending ? "pending" : "all contacted"} · {followUpCount} low ratings →
        </small>
      </button>
    </div>
  );
}
