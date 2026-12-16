import FollowUpCard from "../../components/FollowUpCard";
import KpiCards from "../../components/KpiCards";
import LatestComments from "../../components/LatestComments";
import Satisfaction from "../../components/Satisfaction";
import RatingTrend from "../../components/charts/RatingTrend";
import SpreadBars from "../../components/charts/SpreadBars";
import { roundedScore } from "../../lib/stats";
import { pageZoom } from "../../../../ui/zoom";
import "./Overview.css";

// A soft light that follows the mouse over the cards (each card with .spot reads --mx / --my).
function moveSpot(event) {
  const card = event.target.closest?.(".spot");
  if (!card) return;
  const box = card.getBoundingClientRect();
  const z = pageZoom(); // screen pixels → the page's zoomed pixels (src/ui/zoom.js)
  card.style.setProperty("--mx", `${(event.clientX - box.left) / z}px`);
  card.style.setProperty("--my", `${(event.clientY - box.top) / z}px`);
}

// OVERVIEW: KPI cards, the rating trend, latest comments, satisfaction by service, the rating spread, the
// customers to follow up. Branches side by side are in the BRANCHES tab (tabs/branches).
// previous: the reviews of the period before (or null), for the changes. compare: "vs the 30 days before".
// live: the time filter runs up to now.
export default function OverviewTab({
  reviews,
  previous,
  range,
  compare,
  periodLabel,
  live,
  comments,
  followUp,
  pending,
  onToggle,
  onOpenFollowUp,
  onOpenComments,
  onSeeLow,
}) {
  return (
    <div className="overview" onPointerMove={moveSpot}>
      <KpiCards
        reviews={reviews}
        previous={previous}
        range={range}
        compare={compare}
        pending={pending}
        followUpCount={followUp.length}
        onOpenFollowUp={onOpenFollowUp}
      />
      <div className="ov-top">
        <div className="ov-stack">
          <RatingTrend reviews={reviews} range={range} periodLabel={periodLabel} />
          <Satisfaction reviews={reviews} previous={previous} onSeeLow={onSeeLow} />
        </div>
        <LatestComments comments={comments} live={live} onSeeAll={onOpenComments} />
      </div>
      <div className="ov-mid">
        <section className="panel spread-card spot">
          <h3>Rating spread</h3>
          <p className="panel-sub">Each review's rating, rounded</p>
          <SpreadBars values={reviews.map(roundedScore)} />
        </section>
        <FollowUpCard followUp={followUp} onToggle={onToggle} onOpen={onOpenFollowUp} />
      </div>
    </div>
  );
}
