import { Fragment } from "react";
import { QUESTIONS } from "../../core/questions";
import Icon from "../../ui/Icon";
import WhyBox from "./WhyBox";

const HINTS = ["Poor", "Okay", "Good", "Great", "Excellent"];

// QUESTIONS: one tappable star row per question, with an icon and a word for the chosen rating.
// A question in `whyKeys` (rated low, and it has "What was wrong?" choices) gets a WhyBox under it; the
// first of them also asks "What was your order?".
export default function Questions({ answers, onChange, whyKeys = [], reasons = {}, onReason, order, onOrder }) {
  return (
    <>
      {QUESTIONS.map((question, index) => {
        const current = answers[question.key] || 0;
        const asksWhy = whyKeys.includes(question.key);
        return (
          <Fragment key={question.key}>
            <div className={asksWhy ? "row stagger low" : "row stagger"} style={{ "--i": index + 2 }}>
              <label>
                <span className="q-text">
                  {question.icon && (
                    <span className="q-icon">
                      <Icon name={question.icon} size={17} />
                    </span>
                  )}
                  {question.label}
                  {!question.required && <span className="q-optional">optional</span>}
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
                {current ? HINTS[current - 1] : " "}
              </span>
            </div>
            {asksWhy && (
              <WhyBox
                question={question}
                reason={reasons[question.key] || ""}
                onReason={(reason) => onReason(question.key, reason)}
                askOrder={question.key === whyKeys[0]}
                order={order}
                onOrder={onOrder}
              />
            )}
          </Fragment>
        );
      })}
    </>
  );
}
