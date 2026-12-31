// ADVANCED ANALYTICS: the week with its bad day, and the reason above it
import "./Analytics.css";
import "./scenes.css";

const WEEK = [
  ["Mon", 4.1],
  ["Tue", 4.1],
  ["Wed", 4.2],
  ["Thu", 4.0],
  ["Fri", 2.4],
  ["Sat", 3.4],
  ["Sun", 3.9],
];

export default function Analytics() {
  return (
    <div className="scene scene-week">
      {WEEK.map(([day, rating]) => (
        <p className={day === "Fri" ? "is-bad" : undefined} key={day}>
          {day === "Fri" && <em>Slow service</em>}
          <b>{rating.toFixed(1)}</b>
          <i style={{ height: rating * 56 }} />
          <span>{day}</span>
        </p>
      ))}
    </div>
  );
}
