// WEEKLY AI REPORTS: what guests wrote goes into the AI, and what to fix first comes out. Never the report's own page.
import "./AiReport.css";
import { Lines } from "./parts.jsx";
import Icon from "../../../ui/Icon.jsx";
import { Rating } from "../../../ui/Stars.jsx";

// stars, the words, and how low the note stands
const NOTES = [
  [5, "Best latte in town", 36],
  [2, "Waited 20 minutes", 150],
  [3, "Slow on Friday", 264],
];

export default function AiReport() {
  return (
    <div className="scene scene-ai">
      <Lines
        id="ai-light"
        light={[282, 186, 130]}
        lines="M206 71C250 71 246 186 282 186M206 185H282M206 299C250 299 246 186 282 186M282 186H344"
      />
      {NOTES.map(([count, words, top]) => (
        <div className="ai-note wide-only" style={{ top }} key={words}>
          <Rating count={count} size={16} />
          <b>{words}</b>
        </div>
      ))}
      <span className="ai-orb wide-only">
        <Icon name="spark" size={38} stroke={1.7} />
      </span>
      <div className="scene-card ai-fix">
        <small>Monday, 9:00</small>
        <b>Fix this first: Friday evenings.</b>
        <p>Guests wait too long.</p>
        <p className="ai-do">
          <i>
            <Icon name="check" size={16} stroke={3} />
          </i>
          Add one person, 18:00 to 21:00
        </p>
      </div>
    </div>
  );
}
