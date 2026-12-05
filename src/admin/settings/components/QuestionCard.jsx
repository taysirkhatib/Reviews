import Icon from "../../../ui/Icon";
import { LABEL_MAX, QUESTION_ICONS, SHORT_MAX } from "../../../core/questions";
import { TextField } from "./Fields";

const ICON_NAMES = {
  cup: "Cup",
  clock: "Clock",
  smile: "Smile",
  star: "Star",
  heart: "Heart",
  sparkle: "Sparkle",
  car: "Car",
  bag: "Bag",
  thumbUp: "Thumbs up",
  tag: "Price tag",
  user: "Person",
  chat: "Speech bubble",
  store: "Shop",
};

// What's wrong with a question's text, if anything: { label, short } messages.
export function questionProblems(question) {
  return {
    label: question.label.trim() ? "" : "Write the question customers will see.",
    short: question.short.trim() ? "" : "Give it a short name.",
  };
}

// One question in Settings > Questions: its wording, short name, icon, required switch and ↑ / ↓.
export default function QuestionCard({ question, index, count, edited, onChange, onMove }) {
  const problems = questionProblems(question);
  const set = (changes) => onChange({ ...question, ...changes });
  return (
    <article className={edited ? "panel set-card q-card edited" : "panel set-card q-card"}>
      <header className="q-card-head">
        <span className="q-num" aria-hidden="true">
          {index + 1}
        </span>
        <div className="q-card-title">
          <b>{question.label.trim() || "Untitled question"}</b>
          <small>
            {edited ? <span className="q-edited">Not saved yet</span> : null}
            Saved in the <code>{question.key}</code> column
          </small>
        </div>
        <div className="q-move">
          <button
            type="button"
            className="icon-btn"
            aria-label={`Move "${question.label}" up`}
            title="Move up"
            disabled={index === 0}
            onClick={() => onMove(-1)}
          >
            <Icon name="arrowUp" size={16} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={`Move "${question.label}" down`}
            title="Move down"
            disabled={index === count - 1}
            onClick={() => onMove(1)}
          >
            <Icon name="arrowDown" size={16} />
          </button>
        </div>
      </header>

      <div className="q-fields">
        <TextField
          label="Question"
          value={question.label}
          maxLength={LABEL_MAX}
          onChange={(event) => set({ label: event.target.value })}
          error={problems.label}
          hint={`What customers read above the stars. ${question.label.length}/${LABEL_MAX}`}
        />
        <TextField
          label="Short name"
          value={question.short}
          maxLength={SHORT_MAX}
          onChange={(event) => set({ short: event.target.value })}
          error={problems.short}
          hint="Used where space is tight: the Follow-up table and the calendar."
        />
      </div>

      <div className="set-input">
        <span className="set-label" id={`icon-${question.key}`}>
          Icon
        </span>
        <div className="icon-pick" role="radiogroup" aria-labelledby={`icon-${question.key}`}>
          {[null, ...QUESTION_ICONS].map((name) => {
            const active = (question.icon || null) === name;
            const title = name ? ICON_NAMES[name] || name : "No icon";
            return (
              <button
                key={name || "none"}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={title}
                title={title}
                className={active ? "icon-opt active" : "icon-opt"}
                onClick={() => set({ icon: name })}
              >
                {name ? <Icon name={name} size={18} /> : <span className="icon-none" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>

      <label className="set-switch">
        <input type="checkbox" checked={question.required} onChange={(event) => set({ required: event.target.checked })} />
        <span className="switch" aria-hidden="true" />
        <span>
          <b>Required</b>
          <small>
            {question.required
              ? "Customers must rate it before they can send."
              : "Customers can skip it. It shows as “optional” on the rating page."}
          </small>
        </span>
      </label>
    </article>
  );
}
