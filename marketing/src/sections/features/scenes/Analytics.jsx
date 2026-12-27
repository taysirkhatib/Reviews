// ADVANCED ANALYTICS: the week with its bad day, the reason beside it, and the month
import "./Analytics.css";
import "./scenes.css";
import { Fade, curve, plot } from "../../../ui/charts.jsx";
import Stars from "../../../ui/Stars.jsx";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const ROOM = { x: 34, y: 20, width: 348, height: 150, low: 2.8, high: 4.6 };
const THIS_WEEK = plot([4.1, 4.1, 4.2, 4.0, 3.1, 3.4, 3.9], ROOM);
const WEEK_BEFORE = plot([4.2, 4.1, 4.3, 4.2, 4.0, 4.1, 4.2], ROOM);
const [FRIDAY, LOW] = THIS_WEEK[4];
const heightOf = (rating) => plot([rating, rating], ROOM)[0][1];

// the days of the month, from 1 (good) to 3 (bad): every Friday is the weak one
const MONTH = [1, 1, 1, 1, 3, 2, 1, 1, 1, 1, 2, 3, 1, 1, 1, 2, 1, 1, 3, 2, 1, 1, 1, 1, 1, 3, 2, 1];
const SERVICES = [
  ["Speed", 2.9],
  ["Coffee", 4.4],
  ["Staff", 4.2],
];

const Week = () => (
  <svg width="410" height="216" viewBox="0 0 410 216" fill="none" aria-hidden="true">
    <Fade id="week-area" />
    {[4.5, 4, 3.5, 3].map((rating) => (
      <g key={rating}>
        <path d={`M28 ${heightOf(rating)}H396`} stroke="var(--line)" />
        <text x="8" y={heightOf(rating) + 4}>
          {rating.toFixed(1)}
        </text>
      </g>
    ))}
    <rect x={FRIDAY - 27} y="8" width="54" height="178" rx="10" fill="var(--red-light)" opacity=".11" />
    <path d={`${curve(THIS_WEEK)}V186H34z`} fill="url(#week-area)" />
    <path d={curve(WEEK_BEFORE)} stroke="var(--steel)" strokeWidth="2" strokeDasharray="3 6" strokeLinecap="round" />
    <path d={curve(THIS_WEEK)} stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" />
    <circle className="week-pulse" cx={FRIDAY} cy={LOW} r="15" fill="var(--red-light)" opacity=".22" />
    <circle cx={FRIDAY} cy={LOW} r="7" fill="var(--red-light)" stroke="var(--white)" strokeWidth="2.6" />
    {DAYS.map((day, i) => (
      <text className={day === "Fri" ? "is-bad" : undefined} x={34 + i * 58} y="208" key={day}>
        {day}
      </text>
    ))}
  </svg>
);

export default function Analytics() {
  return (
    <div className="scene scene-trend">
      <div className="scene-card week">
        <div>
          <span>
            <b>Rating trend</b>
            <small>Jounieh, this week</small>
          </span>
          <strong>
            3.8
            <Stars count={1} size={22} />
          </strong>
        </div>
        <Week />
        <p>
          <b>Friday, 3.1</b>
          Slow service
        </p>
      </div>
      <div className="scene-card month wide-only">
        <b>This month</b>
        <div>
          {MONTH.map((level, i) => (
            <i className={`level-${level}`} key={i} />
          ))}
        </div>
      </div>
      <div className="scene-card services wide-only">
        <b>Satisfaction by service</b>
        {SERVICES.map(([name, rating]) => (
          <p key={name}>
            {name}
            <i>
              <i style={{ width: `${rating * 20}%` }} />
            </i>
            <b>{rating.toFixed(1)}</b>
          </p>
        ))}
      </div>
    </div>
  );
}
