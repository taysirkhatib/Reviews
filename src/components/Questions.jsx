import { QUESTIONS } from "../data/questions";
import Icon from "./Icon";
import "../styles/center-fix.css";

const ICONS = { coffee: "cup", speed: "clock", staff: "smile" };
const HINTS = ["Poor", "Okay", "Good", "Great", "Excellent"];

// QUESTIONS: one tappable star row per question, with an icon and a word for the chosen rating.
export default function Questions({ answers, onChange }) {
  return (
    <>
      {QUESTIONS.map((question, index) => {
        const current = answers[question.key] || 0;
        return (
          <div className="row stagger" key={question.key} style={{ "--i": index + 2 }}>
            <label>
              <span className="q-text">
                {ICONS[question.key] && (
                  <span className="q-icon">
                    <Icon name={ICONS[question.key]} size={17} />
                  </span>
                )}
                {question.label}
              </span>
            </label>
            <div className="stars">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  type="button"
                  key={value}
                  className={value <= current ? "on" : ""}
                  aria-label={`${value} stars`}
                  onClick={() => onChange(question.key, value)}
                >
                  ★
                </button>
              ))}
            </div>
            <span className="star-hint" key={current}>
              {current ? HINTS[current - 1] : "\u00a0"}
            </span>
          </div>
        );
      })}
    </>
  );
}
