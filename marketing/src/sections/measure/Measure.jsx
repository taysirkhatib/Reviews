// NOW IT'S A NUMBER: a coffee machine turns the guests' stars into one score per question. The switch: last month, this month.
import "./Measure.css";
import Machine from "./Machine.jsx";
import { usePouring } from "./usePouring.js";
import Split from "../../ui/Split.jsx";
import Stars from "../../ui/Stars.jsx";
import Switch from "../../ui/Switch.jsx";

const QUESTIONS = ["Speed", "Coffee", "Staff"];

// Sample numbers. what: the thing that changed between the two months
const MONTHS = [
  { what: "One barista on busy days. Guests waited.", ratings: 268, scores: [3.1, 4.7, 4.4] },
  { what: "A second barista on busy days. It worked.", ratings: 312, scores: [4.4, 4.7, 4.8] },
];

export default function Measure() {
  const { picture, month, level, pour } = usePouring();
  const [before, now] = MONTHS;
  const between = (from, to) => from + (to - from) * level;
  const results = QUESTIONS.map((question, i) => {
    const more = now.scores[i] - before.scores[i];
    return { question, score: between(before.scores[i], now.scores[i]), gain: level === 1 && more ? `+${more.toFixed(1)}` : "" };
  });
  return (
    <Split
      id="measure"
      title={
        <>
          Good service is a&nbsp;feeling. <span>Now it’s a&nbsp;number.</span>
        </>
      }
      text="Your guests score the speed, the coffee and the staff. Change something, then see if it worked."
      picture={
        <div className="measure-picture" ref={picture}>
          <Machine ratings={Math.round(between(before.ratings, now.ratings))} results={results} month={month} level={level} />
          <ul className="measure-results">
            {results.map(({ question, score, gain }) => (
              <li key={question}>
                <small>{question}</small>
                <b>
                  {score.toFixed(1)}
                  <Stars count={1} size={20} />
                </b>
                <em>{gain}</em>
              </li>
            ))}
          </ul>
        </div>
      }
      note="Sample numbers"
    >
      <Switch label="Which month" options={["Last month", "This month"]} picked={month} onPick={(to) => pour(to)} />
      <p className="measure-what" aria-live="polite">
        {MONTHS[month].what}
      </p>
    </Split>
  );
}
