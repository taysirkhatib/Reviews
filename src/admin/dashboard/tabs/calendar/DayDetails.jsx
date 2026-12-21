import StarRow from "../../../../ui/StarRow";
import { LOW_RATING_MAX } from "../../../../config/settings";
import { formatAverage } from "../../../../core/format";
import Modal from "../../../shell/Modal";
import { useBranchLabel } from "../../lib/branchLabel";
import { Bone } from "../../components/Skeleton";
import { DASHBOARD } from "../../../../errors";

const timeOf = (iso) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const longDate = (date) => date.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
const newestFirst = (a, b) => new Date(b.created_at) - new Date(a.created_at);

// Five colours, one per band of the day's average (rounded to one decimal): red for weak days, plain for
// the middle, gold for great ones. The calendar's cards, its colour key and the panel's pill all use these.
export const TONES = [
  { id: "poor", name: "Poor", range: "< 3.0", words: "under 3.0" },
  { id: "weak", name: "Weak", range: "3.0–3.4", words: "3.0 to 3.4" },
  { id: "okay", name: "Okay", range: "3.5–3.9", words: "3.5 to 3.9" },
  { id: "good", name: "Good", range: "4.0–4.4", words: "4.0 to 4.4" },
  { id: "great", name: "Great", range: "4.5+", words: "4.5 and up" },
];
export function toneOf(avg) {
  const x = Math.round(avg * 10) / 10;
  return x < 3 ? 0 : x < 3.5 ? 1 : x < 4 ? 2 : x < 4.5 ? 3 : 4;
}

// ONE DAY: its average and colour, how many reviews and low ratings, each service best first (▲ / ▼),
// and that day's comments newest first. Shown in the calendar's side panel on wide screens and in a popup
// on phones. `day` comes from CalendarTab ({ date, rows, stats, failed }), so today's keeps updating as reviews
// come in; rows is null while its comments load (failed: they couldn't).
// fresh: ids of reviews that arrived while the page was open (tagged NEW).
export function DayBody({ day, fresh, showTitle = true }) {
  const branchOf = useBranchLabel();
  const { date, rows, stats, failed } = day;
  if (!stats) {
    return (
      <>
        {showTitle && <h3 className="day-title">{longDate(date)}</h3>}
        <p className="day-empty">No reviews yet today. New ones show up here as soon as they are saved.</p>
      </>
    );
  }
  const tone = TONES[toneOf(stats.avg)];
  const comments = rows && rows.filter((r) => r.comment).sort(newestFirst);
  const marker = (question) => {
    if (stats.allEqual) return null;
    if (question === stats.best.question) return <em className="cal-up">▲</em>;
    if (question === stats.worst.question) return <em className="cal-down">▼</em>;
    return null;
  };

  return (
    <>
      <div className="day-head">
        {showTitle && <h3 className="day-title">{longDate(date)}</h3>}
        <div className="day-score">
          <span className="day-avg">
            {formatAverage(stats.avg)}
            <i>★</i>
          </span>
          <span className={`day-tone t-${tone.id}`}>
            <span className="cal-swatch" aria-hidden="true" />
            {tone.name} day
          </span>
        </div>
        <span className="day-sub">
          {stats.count} {stats.count === 1 ? "review" : "reviews"} ·{" "}
          <span className={stats.low ? "day-low bad" : "day-low ok"}>
            {stats.low ? `${stats.low} with a service at ${LOW_RATING_MAX} ★ or less` : "no low ratings"}
          </span>
        </span>
      </div>

      <div className="day-part">
        <span className="day-h">BY SERVICE, BEST FIRST</span>
        {stats.services.map(({ question, avg }) => (
          <div className="day-svc" key={question.key}>
            <span className="day-mark">{marker(question)}</span>
            <span className="day-name">{question.short || question.label}</span>
            <span className="day-track">
              <i style={{ width: `${(avg / 5) * 100}%` }} />
            </span>
            <b>{formatAverage(avg)}</b>
          </div>
        ))}
      </div>

      <div className="day-part">
        <span className="day-h">COMMENTS ({comments ? comments.length : stats.comments})</span>
        {(comments ? comments.length === 0 : !stats.comments) ? (
          <p className="day-empty">No comments this day.</p>
        ) : !comments && failed ? (
          <p className="day-empty">{DASHBOARD.commentsFailed}</p>
        ) : !comments ? (
          <ul className="day-cmts" role="status" aria-label="Loading comments">
            {Array.from({ length: Math.min(stats.comments, 3) }, (_, i) => (
              <li key={i}>
                <Bone w="45%" h={9} />
                <Bone h={10} />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="day-cmts">
            {comments.map((review) => {
              const isNew = fresh && fresh.has(review.id);
              return (
                <li key={review.id} className={isNew ? "new" : undefined}>
                  <span className="day-cmt-top">
                    <span>
                      {timeOf(review.created_at)}
                      {branchOf && ` · ${branchOf(review.branch_id)}`} · <StarRow value={review.overall} />
                    </span>
                    {isNew && <b className="day-new">NEW</b>}
                  </span>
                  <p dir="auto">{review.comment}</p>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}

// Phones: the same day in a popup.
export default function DayDetails({ day, fresh, onClose }) {
  return (
    <Modal title={longDate(day.date)} onClose={onClose}>
      <div className="day-modal">
        <DayBody day={day} fresh={fresh} showTitle={false} />
      </div>
    </Modal>
  );
}
