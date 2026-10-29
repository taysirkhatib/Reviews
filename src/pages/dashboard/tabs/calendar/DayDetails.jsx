import StarRow from "../../../../shared/components/StarRow";
import { LOW_RATING_MAX } from "../../../../config/settings";
import { formatAverage } from "../../../../shared/lib/format";
import Modal from "../../components/Modal";

const timeOf = (iso) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

// CALENDAR DAY popup: each service's average (best first), low ratings and that day's comments.
// `day` comes from CalendarTab ({ date, rows, stats }), so today's popup keeps updating too.
export default function DayDetails({ day, onClose }) {
  const { date, rows, stats } = day;
  const comments = rows.filter((r) => r.comment);
  const marker = (question) => {
    if (stats.allEqual) return null;
    if (question === stats.best.question) return <em className="cal-up">▲</em>;
    if (question === stats.worst.question) return <em className="cal-down">▼</em>;
    return null;
  };

  return (
    <Modal title={date.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })} onClose={onClose}>
      <p className="day-sub">
        <b>{formatAverage(stats.avg)} ★</b> average · {stats.count} {stats.count === 1 ? "review" : "reviews"}
      </p>

      {stats.services.map(({ question, avg }) => (
        <div className="day-svc" key={question.key}>
          <span>{question.label}</span>
          <div className="track">
            <i style={{ width: `${(avg / 5) * 100}%` }} />
          </div>
          <b>{formatAverage(avg)}</b>
          {marker(question) || <span />}
        </div>
      ))}

      <p className="day-low">
        {stats.low
          ? `${stats.low} ${stats.low === 1 ? "review" : "reviews"} with a service rated ${LOW_RATING_MAX} ★ or less`
          : "No low ratings this day"}
      </p>

      <h4 className="day-h">COMMENTS ({comments.length})</h4>
      {comments.length === 0 ? (
        <p className="day-low">No comments this day.</p>
      ) : (
        <ul className="day-cmts">
          {comments.map((review) => (
            <li key={review.id}>
              <span className="muted">{timeOf(review.created_at)}</span> <StarRow value={review.overall} />
              <p dir="auto">{review.comment}</p>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
