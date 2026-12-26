import { Fragment } from "react";
import { QUESTIONS } from "../../core/questions";
import Icon from "../../ui/Icon";
import { WORDS } from "@shop/language";
import { FIGURES } from "@shop/figures";
import { questionLabel } from "../lib/language";
import WhyBox from "./WhyBox";

// QUESTIONS: one tappable star row per question, with an icon and a word for the chosen rating.
// lang / words: the form's language (tenants/<shop>/language.js); a question's Arabic wording is `labelAr`.
// A question in `whyKeys` (rated low, and it has "What was wrong?" choices) gets a WhyBox under it.
// In a shop with figures (tenants/<shop>/figures.js) one stands on each question's box, only to look at.
export default function Questions({
  lang = "en",
  words = WORDS.en,
  answers,
  onChange,
  whyKeys = [],
  reasons = {},
  onReason,
  onOther,
}) {
  return (
    <>
      {QUESTIONS.map((question, index) => {
        const current = answers[question.key] || 0;
        const asksWhy = whyKeys.includes(question.key);
        const figure = FIGURES?.[question.key];
        return (
          <Fragment key={question.key}>
            <div
              className={["row stagger", asksWhy && "low", figure && "figured"].filter(Boolean).join(" ")}
              style={{ "--i": index + 2 }}
            >
              {figure && <img className="q-figure" src={figure.src} style={figure.style} alt="" />}
              <label>
                <span className="q-text">
                  {question.icon && (
                    <span className="q-icon">
                      <Icon name={question.icon} size={17} />
                    </span>
                  )}
                  {questionLabel(question, lang)}
                  {!question.required && <span className="q-optional">{words.optional}</span>}
                </span>
              </label>
              <div className="stars">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    type="button"
                    key={value}
                    className={value <= current ? "on" : ""}
                    aria-label={words.stars(value)}
                    onClick={() => onChange(question.key, value)}
                  >
                    ★
                  </button>
                ))}
              </div>
              <span className="star-hint" key={current}>
                {current ? words.hints[current - 1] : " "}
              </span>
            </div>
            {asksWhy && (
              <WhyBox
                lang={lang}
                words={words}
                question={question}
                reason={reasons[question.key] || ""}
                onReason={(reason) => onReason(question.key, reason)}
                onOther={onOther}
              />
            )}
          </Fragment>
        );
      })}
    </>
  );
}
