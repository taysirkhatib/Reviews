// HOW IT WORKS: five steps, from the scan to the growing rating. Their pictures stand on one long table; each one is drawn
// around the middle of its own step, 304 high, with the table's top 246 down.
import "./Steps.css";
import Alert from "./Alert.jsx";
import Fixed from "./Fixed.jsx";
import RatePages from "./RatePages.jsx";
import Scan from "./Scan.jsx";
import { Spark } from "../../ui/charts.jsx";
import { Paint } from "../../ui/drawing.jsx";
import Stars from "../../ui/Stars.jsx";

const STEPS = [
  { title: "Guest scans", line: "No app", Picture: Scan },
  { title: "Your own rate page", line: "Your logo, your colours", Picture: RatePages },
  { title: "You hear at once", line: "On Telegram", Picture: Alert },
  { title: "You fix it", line: "The dish or the shop", Picture: Fixed },
  { title: "Rating grows", line: "You see it weekly", Picture: () => <ellipse className="step-shade" cy="262" rx="104" ry="8" /> },
];

export default function Steps() {
  return (
    <section className="steps" id="how-it-works">
      <svg className="paints" width="0" height="0" aria-hidden="true">
        <Paint id="paint-camera" stops={[[0, "wood-3"], [1, "brand-soft"]]} />
        <Paint id="paint-locked" stops={[[0, "wood-4"], [1, "ink"]]} />
        <Paint id="paint-button" stops={[[0, "copper"], [1, "accent-dark"]]} />
      </svg>
      <h2>
        How one scan <span>grows your business.</span>
      </h2>
      <ol>
        {STEPS.map(({ title, line, Picture }, i) => (
          <li key={title}>
            <div className="step-picture" aria-hidden="true">
              <svg viewBox="-130 0 260 304">
                <Picture />
              </svg>
              {i === STEPS.length - 1 && (
                <div className="step-rating">
                  <p>
                    <b>4.6</b>
                    <Stars count={1} size={22} />
                    <em>+0.8</em>
                  </p>
                  <Spark id="step-spark" values={[3.7, 3.8, 3.9, 3.9, 4.1, 4.3, 4.6]} width={148} height={58} />
                </div>
              )}
              <b className="step-number">{i + 1}</b>
            </div>
            <h3>{title}</h3>
            <p>{line}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
