// THE LAPTOP: a look at the dashboard, for one branch or all of them. The numbers are samples (numbers.js).
import { isLow, WEEK } from "./numbers.js";
import Icon from "../../ui/Icon.jsx";
import { Mark } from "../../ui/Logo.jsx";
import Stars from "../../ui/Stars.jsx";

const MENU = ["home", "chat", "call", "calendar", "users", "shop", "spark"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const initials = (name) => name.replace(/(\S)\S*\s*/g, "$1");

const Figure = ({ label, value, note, tone }) => (
  <div className="screen-card screen-figure">
    <small>{label}</small>
    <b>{value}</b>
    <em className={tone}>{note}</em>
  </div>
);

const Bar = ({ share, className }) => (
  <i className="screen-bar">
    <i className={className} style={{ width: `${share * 100}%` }} />
  </i>
);

export default function Laptop({ picked }) {
  const { name, reviews, moreReviews, average, change, low, lowChange, contacted, days, reasons, latest } = WEEK[picked];
  const busiest = Math.max(...days);
  const mostSaid = Math.max(3, ...Object.values(reasons)) * 1.08; // the longest bar stops just before the end
  return (
    <div className="laptop">
      <div className="laptop-lid">
        <div className="laptop-screen">
          <div className="screen-menu">
            <Mark size={30} />
            {MENU.map((icon, i) => (
              <span className={i ? undefined : "is-open"} key={icon}>
                <Icon name={icon} />
              </span>
            ))}
          </div>
          <div className="screen-page">
            <div className="screen-top">
              <p>
                <b>Overview</b>
                <small>This week, {picked ? name : "all branches"}</small>
              </p>
              <span className="screen-who">
                <i className="screen-face">SA</i>
                Owner
              </span>
            </div>
            <div className="screen-figures">
              <Figure label="Reviews this week" value={reviews} note={moreReviews} tone="is-good" />
              <Figure
                label="Average rating"
                value={
                  <>
                    {average}
                    <Stars count={1} size={19} />
                  </>
                }
                note={`${change > 0 ? "+" : "−"}${Math.abs(change)}`}
                tone={change > 0 ? "is-good" : "is-bad"}
              />
              <Figure label="Low ratings" value={low} note={lowChange} tone={lowChange.endsWith("fewer") ? "is-good" : "is-bad"} />
              <Figure label="Contacted" value={contacted} note={`of ${low}`} />
            </div>
            <div className="screen-cards">
              <div className="screen-card">
                <b>Reviews by day</b>
                <div className="screen-days">
                  {days.map((count, i) => (
                    <span className={count === busiest ? "is-busiest" : undefined} key={DAYS[i]}>
                      <b>{count}</b>
                      <i style={{ height: Math.round((count / busiest) * 78) }} />
                      {DAYS[i]}
                    </span>
                  ))}
                </div>
              </div>
              <div className="screen-card screen-reasons">
                <b>What needs work</b>
                {Object.entries(reasons).map(([reason, count]) => (
                  <p key={reason}>
                    <span>{reason}</span>
                    <b>{count}</b>
                    <Bar share={count / mostSaid} />
                  </p>
                ))}
              </div>
              <div className="screen-card screen-branches">
                <b>Branches</b>
                {WEEK.slice(1).map((branch) => (
                  <p className={branch.name === name ? "is-picked" : undefined} key={branch.name}>
                    <span>{branch.name}</span>
                    <Bar share={branch.average / 5} className={isLow(branch.average) ? "is-low" : undefined} />
                    <b>{branch.average}</b>
                    <Stars count={1} size={15} />
                  </p>
                ))}
              </div>
              <div className="screen-card screen-latest">
                <b>Latest low ratings</b>
                {latest.map(([guest, reason, isContacted]) => (
                  <p key={guest}>
                    <i className="screen-face">{initials(guest)}</i>
                    <span>
                      {guest}
                      <small>{reason}</small>
                    </span>
                    <em className={isContacted ? "is-good" : undefined}>{isContacted ? "Contacted" : "New"}</em>
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="laptop-foot" />
    </div>
  );
}
