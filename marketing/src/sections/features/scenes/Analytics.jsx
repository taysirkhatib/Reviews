// ADVANCED ANALYTICS: the week as a street. Each tower is a day, as tall as its rating; a branch button rebuilds it.
import { useState } from "react";
import { Drawing, Houses } from "./parts.jsx";
import "./Analytics.css";
import Choices from "../Choices.jsx";
import { Shade } from "../../../ui/drawing.jsx";
import Stars from "../../../ui/Stars.jsx";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// ratings: Monday to Sunday. note: what stands out, and on which of the seven days
const BRANCHES = [
  { name: "Hamra", ratings: [4.6, 4.7, 4.6, 4.8, 4.7, 4.9, 4.8], day: 5, note: "Best day" },
  { name: "Verdun", ratings: [4.4, 4.5, 4.6, 4.5, 4.4, 4.6, 4.6], day: 2, note: "Steady" },
  { name: "Jounieh", ratings: [4.1, 4.1, 4.2, 4.0, 3.1, 3.4, 3.9], day: 4, note: "Slow service", isBad: true },
];

const OLD_TOWN = [
  [-46, 60, 262, "gable"],
  [28, 70, 170, "dome"],
  [116, 62, 196, "flat"],
  [560, 66, 132, "steps"],
  [636, 56, 246, "gable"],
];

const height = (rating) => Math.round(rating * 50);

export default function Analytics() {
  const [picked, setPicked] = useState(2);
  const { name, ratings, day, note, isBad } = BRANCHES[picked];
  const average = (ratings.reduce((sum, rating) => sum + rating) / ratings.length).toFixed(1);
  const best = Math.max(...ratings);
  const title = `${DAYS[day]}, ${ratings[day]}`;
  return (
    <div className="scene scene-analytics">
      <div className="scene-art">
        <Drawing width={640}>
          <circle cx="470" cy="120" r="150" fill="var(--lamp-pale)" />
          <g fill="none" stroke="var(--brand-soft)" strokeWidth="1.2">
            <circle cx="470" cy="120" r="170" opacity=".45" />
            <circle cx="470" cy="120" r="190" opacity=".22" />
          </g>
          <Houses list={OLD_TOWN} wall="var(--stone-dark)" light="var(--page)" lit={0} />
          <Shade x={320} y={376} rx={330} ry={13} />
        </Drawing>
      </div>
      <div className="branch">
        <span>
          <small>{name}, this week</small>
          <strong className="score">
            {average}
            <Stars count={1} size={26} />
          </strong>
        </span>
        <Choices label="Branch" options={BRANCHES.map((branch) => branch.name)} picked={picked} onPick={setPicked} />
      </div>
      <div className="towers" role="img" aria-label={`${name}, average ${average} this week. ${title}: ${note}`}>
        {ratings.map((rating, i) => (
          <div className={isBad && i === day ? "tower bad" : "tower"} style={{ height: height(rating) }} key={DAYS[i]}>
            <i />
            <b>{DAYS[i].slice(0, 3)}</b>
          </div>
        ))}
        <p
          className={isBad ? "tower-note bad" : "tower-note"}
          style={{
            left: `${((day + 0.5) / 7) * 100}%`,
            bottom: height(best) + 16,
            "--down": `${height(best) - height(ratings[day]) + 8}px`,
          }}
        >
          <b>{title}</b>
          {note}
        </p>
      </div>
    </div>
  );
}
