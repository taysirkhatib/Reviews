import Icon from "../../../ui/Icon";
import { LOW_RATING_MAX } from "../../../config/settings";
import { LABEL_MAX, QUESTION_ICONS, REASON_MAX, REASONS_MAX, SHORT_MAX } from "../../../core/questions";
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

// What's wrong with a question's text, if anything: { label, short, reasons } messages.
export function questionProblems(question) {
  const reasons = (question.reasons || []).map((r) => r.trim().toLowerCase());
  return {
    label: question.label.trim() ? "" : "Write the question customers will see.",
    short: question.short.trim() ? "" : "Give it a short name.",
    reasons: reasons.some((r) => !r)
      ? "Fill in the empty choice, or remove it."
      : new Set(reasons).size < reasons.length
        ? "Two choices read the same. Make each one different."
        : "",
  };
}

// The "What was wrong?" dropdown's choices for one question: edit, remove, add.
function ReasonsEditor({ question, onChange }) {
  const reasons = question.reasons || [];
  const problem = questionProblems(question).reasons;
  const setAt = (index, value) => onChange(reasons.map((r, i) => (i === index ? value : r)));
  // a blank choice, or a repeat of an earlier one
  const same = (r) => r.trim().toLowerCase();
  const isBad = (index) =>
    Boolean(problem) && (!same(reasons[index]) || reasons.findIndex((r) => same(r) === same(reasons[index])) !== index);
  return (
    <div className="set-input q-reasons">
      <span className="set-label" id={`why-${question.key}`}>
        &ldquo;What was wrong?&rdquo; dropdown
      </span>
      <p className="set-hint">
        {reasons.length
          ? `Shown under this question when a customer rates it ${LOW_RATING_MAX} ★ or less. They pick one. “Other” is always added last: it takes them to “Tell us more” to write it.`
          : "No dropdown for this question. Add a choice to show one when a customer rates it low."}
      </p>
      {reasons.length > 0 && (
        <ol className="q-reason-list" aria-labelledby={`why-${question.key}`}>
          {reasons.map((reason, index) => (
            <li key={index} className={isBad(index) ? "set-control invalid" : "set-control"}>
              <span className="q-reason-num" aria-hidden="true">
                {index + 1}
              </span>
              <input
                value={reason}
                maxLength={REASON_MAX}
                placeholder="e.g. Too bitter"
                aria-label={`Choice ${index + 1}`}
                autoFocus={index === reasons.length - 1 && reason === ""}
                onChange={(event) => setAt(index, event.target.value)}
              />
              <button
                type="button"
                className="set-inline-btn"
                aria-label={`Remove “${reason.trim() || `choice ${index + 1}`}”`}
                title="Remove"
                onClick={() => onChange(reasons.filter((_, i) => i !== index))}
              >
                <Icon name="trash" size={15} />
              </button>
            </li>
          ))}
        </ol>
      )}
      {problem && <p className="set-hint error">{problem}</p>}
      <button
        type="button"
        className="tbtn with-icon q-reason-add"
        disabled={reasons.length >= REASONS_MAX}
        title={reasons.length >= REASONS_MAX ? `Up to ${REASONS_MAX} choices` : "Add a choice"}
        onClick={() => onChange([...reasons, ""])}
      >
        <Icon name="plus" size={15} />
        ADD A CHOICE
      </button>
    </div>
  );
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

      <ReasonsEditor question={question} onChange={(reasons) => set({ reasons })} />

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
