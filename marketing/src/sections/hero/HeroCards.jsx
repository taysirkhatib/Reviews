// The eight tilted cards around the headline. They follow useGuestDemo; names and numbers are samples.
import Icon from "../../ui/Icon.jsx";
import Stars from "../../ui/Stars.jsx";
import { useCountUp } from "../../ui/motion.js";

const REVIEWS = 287;
const AVERAGE = 4.7;
// thirty days of averages, 4.4 rising to 4.7
const TREND =
  "M4 38.8C6 37.8 11.8 32.5 15.7 32.5C19.6 32.5 23.6 37.6 27.5 38.6C31.4 39.6 35.3 39.7 39.2 38.6C43.1 37.5 47 32.6 50.9 32C54.8 31.3 58.8 34.3 62.7 34.8C66.6 35.3 70.5 36.8 74.4 35.1C78.3 33.3 82.2 26.4 86.1 24.1C90 21.9 94 21.1 97.9 21.3C101.8 21.6 105.7 25.8 109.6 25.6C113.5 25.5 117.4 21.7 121.3 20.4C125.2 19 129.2 16.9 133.1 17.5C137 18.2 140.9 23.6 144.8 24.1C148.7 24.7 152.6 23 156.5 20.9C160.4 18.8 164.4 12.7 168.3 11.3C172.2 9.9 178 12.2 180 12.4";

function Card({ name, lit, id, children }) {
  return (
    <div className={`float float-${name}`} id={id}>
      <div className={lit === name ? "card is-lit" : "card"}>{children}</div>
    </div>
  );
}

function CalledCard({ demo }) {
  return (
    <Card name="called" lit={demo.lit}>
      <div className="card-head">
        <span className="icon-box green">
          <Icon name="call" />
        </span>
        <b className="card-number green">
          {demo.calledBack}
          <i>/{demo.lowRatings}</i>
        </b>
      </div>
      <p className="card-caption">Guests called back</p>
      <div className="segments" aria-hidden="true">
        {Array.from({ length: demo.lowRatings }, (_, i) => (
          <i key={i} style={{ background: i < demo.calledBack ? "var(--green)" : "var(--line)" }} />
        ))}
      </div>
    </Card>
  );
}

function OverallCard({ demo }) {
  return (
    <Card name="overall" lit={demo.lit}>
      <div className="card-head apart">
        <b>Overall rating</b>
        <span className="trend-up">
          <Icon name="trend" size={17} stroke={2.2} />
        </span>
      </div>
      <div className="star-row" role="img" aria-label="4.7 out of 5 stars">
        <span>
          <Stars size={20} />
        </span>
        <span className="on">
          <Stars size={20} />
        </span>
      </div>
      <svg className="spark" viewBox="0 0 184 52" aria-hidden="true">
        <path className="spark-area" d={`${TREND}L180 52L4 52Z`} />
        <path className="spark-line" d={TREND} />
        <circle cx="180" cy="12.4" r="4.5" />
      </svg>
      <p className="card-small">Last 30 days</p>
    </Card>
  );
}

function WorkCard({ demo, progress }) {
  const bars = [
    { label: "Speed", count: 2, color: "var(--red)" },
    { label: "Coffee", count: 1 + demo.newUnhappy, color: "var(--gold-soft)" },
    { label: "Staff", count: 1, color: "var(--brand-soft)" },
  ];
  return (
    <Card name="work" lit={demo.lit}>
      <div className="card-head">
        <span className="icon-box">
          <Icon name="target" />
        </span>
        <b>What needs work</b>
      </div>
      {bars.map(({ label, count, color }) => (
        <div className="bar" key={label}>
          <span>{label}</span>
          <b>{count}</b>
          <i>
            <em style={{ width: `${Math.min(100, count * 34 * progress)}%`, background: color }} />
          </i>
        </div>
      ))}
      <p className="card-small">Low ratings this week</p>
    </Card>
  );
}

function PublicCard({ demo }) {
  return (
    <Card name="public" lit={demo.lit}>
      <div className="star-row single" role="img" aria-label="5 out of 5 stars">
        <span className="on">
          <Stars size={17} />
        </span>
        <small>Hamra</small>
      </div>
      <p className="card-arabic" lang="ar" dir="rtl">
        أطيب قهوة في الحمرا، والخدمة سريعة.
      </p>
      <button type="button" className="card-switch" aria-pressed={demo.commentShown} onClick={demo.toggleComment}>
        <i style={{ background: demo.commentShown ? "var(--brand)" : "var(--switch-off)" }}>
          <em style={{ translate: demo.commentShown ? "16px 0" : "0 0" }} />
        </i>
        On my reviews page
      </button>
    </Card>
  );
}

function AverageCard({ demo, progress }) {
  return (
    <Card name="average" lit={demo.lit}>
      <div className="card-head centre">
        <b className="card-average">{(AVERAGE * progress).toFixed(1)}</b>
        <span className="gold-star">
          <Stars count={1} size={30} />
        </span>
      </div>
      <p className="card-caption centre">Average rating</p>
      <span className="card-tag green">+0.2 this week</span>
    </Card>
  );
}

function CountCard({ demo, progress }) {
  return (
    <Card name="count" lit={demo.lit}>
      <div className="card-head">
        <span className="icon-box">
          <Icon name="chat" />
        </span>
        <b className="card-number">{Math.round((REVIEWS + demo.newRatings) * progress)}</b>
        <span className="trend-up with-number">
          <Icon name="trend" size={15} stroke={2.4} />+{21 + demo.newRatings}
        </span>
      </div>
      <p className="card-caption">Reviews this week</p>
    </Card>
  );
}

function AlertCard({ demo }) {
  const { guest, stars, called, isNew } = demo.alert;
  return (
    <Card name="alert" lit={demo.lit}>
      <div className="card-head">
        <span className="icon-box dark">
          <Icon name="send" size={18} />
        </span>
        <b>Team alert</b>
        <small>{isNew ? "Just now" : "2 min ago"}</small>
      </div>
      <div className="card-who">
        <b>{guest}</b>
        <span role="img" aria-label={`${stars} out of 5 stars`}>
          {"★".repeat(stars) + "☆".repeat(5 - stars)}
        </span>
      </div>
      <p className="card-why">Coffee: not hot enough</p>
      <button type="button" className={called ? "card-button done" : "card-button"} onClick={demo.toggleCalled}>
        <Icon name={called ? "check" : "call"} size={17} />
        {called ? "Contacted" : "Mark as contacted"}
      </button>
    </Card>
  );
}

function ReportCard({ demo }) {
  return (
    <Card name="report" lit={demo.lit} id="week-report">
      <div className="card-head">
        <span className="icon-box dark">
          <Icon name="spark" />
        </span>
        <b>What to do this week</b>
      </div>
      <div className="card-todo">
        <b>Evening speed</b>
        <span>Add one person, 18:00 to 21:00</span>
      </div>
      <div className="card-todo">
        <b>New iced latte</b>
        <span>Guests ask for it. Keep it.</span>
      </div>
      <p className="card-next">
        <Icon name="clock" size={17} />
        Next AI report: Monday, 9:00
      </p>
    </Card>
  );
}

export default function HeroCards({ demo }) {
  const progress = useCountUp(1700);
  return (
    <div className="hero-cards">
      <div className="hero-side left">
        <CalledCard demo={demo} />
        <OverallCard demo={demo} />
        <WorkCard demo={demo} progress={progress} />
        <PublicCard demo={demo} />
      </div>
      <div className="hero-side right">
        <AverageCard demo={demo} progress={progress} />
        <CountCard demo={demo} progress={progress} />
        <AlertCard demo={demo} />
        <ReportCard demo={demo} />
      </div>
    </div>
  );
}
