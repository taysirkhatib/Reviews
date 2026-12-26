// QUESTIONS: what shop owners ask first. They open and close by themselves (details), one at a time in newer browsers.
import "./Questions.css";
import { contactLink } from "../../config/site.js";
import { Cup, Shade } from "../../ui/drawing.jsx";

const QUESTIONS = [
  ["Do my guests need an app?", "No. They point the camera at your code and your page opens. A few taps and they’re done."],
  [
    "What happens when somebody gives two stars?",
    "We ask what was wrong. Your team gets it on Telegram right away: the branch, the stars, the reason, and the phone number if they left one.",
  ],
  ["Will everybody see my bad ratings?", "No. Your public page shows your average and only the comments you pick."],
  ["I have more than one branch.", "Every branch has its own codes and its own manager. Managers see their branch. You see all of them."],
  ["Does it work in Arabic?", "Yes. One tap switches your questions between English and Arabic."],
  ["How do we start?", "Write to us. We set up your page with your logo, your colours and your questions. You print the codes."],
];

export default function Questions() {
  return (
    <section className="questions" id="questions">
      <div className="questions-inner">
        <div className="questions-title">
          <h2>
            Good questions. <span>Short answers.</span>
          </h2>
          <p>
            Something else? <a href={contactLink()}>Ask us.</a>
          </p>
          <svg width="300" height="250" viewBox="0 0 300 250" aria-hidden="true">
            <Shade x={150} y={238} rx={120} ry={10} />
            <Cup x={149} y={226} size={1.16} steam={false} />
            <path
              className="question-mark"
              d="M118 44C118 4 178 2 178 40C178 66 148 62 148 88"
              fill="none"
              stroke="var(--copper)"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <circle cx="148" cy="108" r="5.5" fill="var(--copper)" />
          </svg>
        </div>
        <div>
          {QUESTIONS.map(([question, answer], i) => (
            <details name="questions" open={i === 0} key={question}>
              <summary>
                <h3>{question}</h3>
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
