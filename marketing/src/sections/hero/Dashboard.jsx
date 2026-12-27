// THE LAPTOP with the owner's screen, which is 880 x 550. The line of its big chart is the growing arrow (growth.js), drawn
// over it in Stage.jsx.
import "./Dashboard.css";
import { RATINGS } from "./growth.js";
import { Fade, Spark, curve, plot } from "../../ui/charts.jsx";
import Icon from "../../ui/Icon.jsx";
import { Mark } from "../../ui/Logo.jsx";

// values: what the number was on its way, and what it is now. trend: its small line
const FIGURES = [
  { name: "Reviews", values: ["2,951", "3,090", "3,214", "3,352", "3,482"], change: "+18%", trend: [4, 5, 5, 6, 7, 7, 9, 10] },
  { name: "Average rating", values: ["3.8", "4.0", "4.2", "4.4", "4.6"], change: "+0.8", trend: [3.7, 3.8, 3.9, 3.9, 4.1, 4.3, 4.4, 4.6] },
  { name: "Low ratings", values: ["64", "58", "52", "46", "41"], change: "−36%", trend: [9, 8, 8, 7, 6, 6, 5, 4] },
  { name: "Contacted", values: ["84%", "87%", "90%", "93%", "96%"], change: "+12%", trend: [6, 6, 7, 7, 8, 9, 9, 10] },
];
const LAST_YEAR = [3.6, 3.7, 3.6, 3.6, 3.7, 3.8, 3.7, 3.7, 3.8, 3.8, 3.7, 3.8];
const REASONS = [
  ["Speed", 52, "accent"],
  ["Food", 30, "peach"],
  ["Staff", 18, "red-light"],
];
const BRANCHES = [
  ["Hamra", 94, "4.7"],
  ["Verdun", 88, "4.6"],
  ["Achrafieh", 86, "4.6"],
  ["Saida", 82, "4.5"],
  ["Jounieh", 70, "4.2"],
];

// A number that rolls up through its earlier values
export const Roll = ({ values }) => (
  <b className="roll">
    <span>
      {values.map((value) => (
        <span key={value}>{value}</span>
      ))}
    </span>
  </b>
);

const ROOM = { x: 30, y: 8, width: 466, height: 258, low: 3.4, high: 4.8 };
const heightOf = (rating) => plot([rating, rating], ROOM)[0][1];

const Chart = () => (
  <svg width="500" height="292" viewBox="0 0 500 292" fill="none">
    <Fade id="dash-area" />
    {[3.5, 4, 4.5].map((rating) => (
      <g key={rating}>
        <path d={`M30 ${heightOf(rating)}H496`} stroke="var(--line)" />
        <text y={heightOf(rating) + 4}>{rating.toFixed(1)}</text>
      </g>
    ))}
    <path className="dash-area" d={`${curve(plot(RATINGS, ROOM))}V266H30z`} fill="url(#dash-area)" />
    <path d={curve(plot(LAST_YEAR, ROOM))} stroke="var(--muted)" strokeWidth="1.8" strokeDasharray="3 5" opacity=".75" />
    {["Jan", "Mar", "May", "Jul", "Sep", "Nov"].map((month, i) => (
      <text x={30 + (i * 2 * 466) / 11} y="288" key={month}>
        {month}
      </text>
    ))}
  </svg>
);

function Donut() {
  const around = 2 * Math.PI * 40.5;
  let done = 0;
  return (
    <svg width="96" height="96" viewBox="0 0 96 96" fill="none">
      {REASONS.map(([name, share, color]) => {
        const start = done;
        done += share;
        return (
          <circle
            cx="48"
            cy="48"
            r="40.5"
            stroke={`var(--${color})`}
            strokeWidth="15"
            strokeDasharray={`${((around * share) / 100 - 3).toFixed(1)} ${around.toFixed(1)}`}
            strokeDashoffset={((-around * start) / 100).toFixed(1)}
            transform="rotate(-90 48 48)"
            key={name}
          />
        );
      })}
    </svg>
  );
}

const Key = ({ color, children }) => (
  <small className="dash-key">
    <i style={{ background: `var(--${color})` }} />
    {children}
  </small>
);

const Screen = () => (
  <div className="dash">
    <div className="dash-menu">
      <Mark size={24} />
      {["home", "chat", "trend", "shop", "users", "spark"].map((name) => (
        <span key={name}>
          <Icon name={name} size={17} />
        </span>
      ))}
    </div>
    <div className="dash-main">
      <div className="dash-row">
        <div>
          <b className="dash-title">Overview</b>
          <small>This year, all branches</small>
        </div>
        <div className="dash-choice">
          <span>Week</span>
          <span>Month</span>
          <span>Year</span>
        </div>
      </div>
      <div className="dash-figures">
        {FIGURES.map(({ name, values, change, trend }, i) => (
          <div className="dash-card" style={{ "--turn": i }} key={name}>
            <small>{name}</small>
            <div className="dash-row">
              <div>
                <Roll values={values} />
                <em>{change}</em>
              </div>
              <Spark id={`dash-spark-${i}`} values={trend} width={62} height={30} />
            </div>
          </div>
        ))}
      </div>
      <div className="dash-columns">
        <div className="dash-card">
          <div className="dash-row">
            <b>Average rating</b>
            <Key color="accent">This year</Key>
            <Key color="muted">Last year</Key>
          </div>
          <Chart />
        </div>
        <div className="dash-card">
          <b>What needs work</b>
          <div className="dash-reasons">
            <Donut />
            <strong>41</strong>
            <div>
              {REASONS.map(([name, share, color]) => (
                <Key color={color} key={name}>
                  {name}
                  <b>{share}%</b>
                </Key>
              ))}
            </div>
          </div>
          <b>Branches</b>
          {BRANCHES.map(([name, width, rating], i) => (
            <p style={{ "--turn": i }} key={name}>
              {name}
              <i>
                <i style={{ width: `${width}%` }} />
              </i>
              <b>{rating}</b>
            </p>
          ))}
        </div>
      </div>
    </div>
  </div>
);

export default function Dashboard() {
  return (
    <div className="hero-laptop">
      <div className="hero-lid">
        <div>
          <Screen />
        </div>
      </div>
      <div className="hero-base" />
    </div>
  );
}
