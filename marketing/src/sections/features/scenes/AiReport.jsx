// WEEKLY AI REPORTS: what guests wrote goes into the AI, and one page comes out
import "./AiReport.css";
import { Lines } from "./parts.jsx";
import { Spark } from "../../../ui/charts.jsx";
import Icon from "../../../ui/Icon.jsx";
import Stars, { Rating } from "../../../ui/Stars.jsx";

// stars, the words, and where the note stands
const NOTES = [
  [5, "Best latte in town", 40, 22],
  [2, "Waited 20 minutes", 52, 108],
  [5, "So friendly!", 52, 194],
  [3, "Slow on Friday", 40, 280],
];
const FINDINGS = [
  ["heart", "Guests love", "The iced latte"],
  ["target", "To fix", "Slow on Friday evening"],
  ["check", "Do this first", "Add one, 18:00 to 21:00"],
];

export default function AiReport() {
  return (
    <div className="scene scene-ai">
      <Lines
        id="ai-light"
        light={[308, 186, 130]}
        lines={`${NOTES.map(([, , x, y]) => `M${x + 166} ${y + 34}C${x + 204} ${y + 34} 262 186 308 186`).join("")}M308 186H376`}
      >
        <circle cx="308" cy="186" r="56" stroke="var(--copper)" strokeOpacity=".28" />
      </Lines>
      {NOTES.map(([count, words, left, top]) => (
        <div className="ai-note wide-only" style={{ left, top }} key={words}>
          <Rating count={count} size={16} />
          <b>{words}</b>
        </div>
      ))}
      <span className="ai-orb wide-only">
        <Icon name="spark" size={38} stroke={1.7} />
      </span>
      <div className="ai-page">
        <div className="ai-top">
          <div>
            <b>Your week</b>
            <small>Ready Monday, 9:00</small>
          </div>
          <strong>
            4.5
            <Stars count={1} size={20} />
          </strong>
        </div>
        <Spark id="ai-spark" values={[3.7, 3.9, 3.8, 4.2, 4, 4.4, 4.5]} width={228} height={58} />
        {FINDINGS.map(([icon, name, words]) => (
          <p key={name}>
            <i>
              <Icon name={icon} size={17} stroke={2.1} />
            </i>
            <span>
              <small>{name}</small>
              <b>{words}</b>
            </span>
          </p>
        ))}
      </div>
    </div>
  );
}
