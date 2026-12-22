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

// The "What was wrong?" dropdown's choices for one question: edit, remove, add. Each choice has an Arabic box
// next to it (reasonsAr, kept in step with reasons) for customers who switch the form to AR.
function ReasonsEditor({ question, onChange }) {
  const reasons = question.reasons || [];
  const arabic = reasons.map((_, i) => question.reasonsAr?.[i] || "");
  const problem = questionProblems(question).reasons;
  const setAt = (index, value) =>
    onChange({ reasons: reasons.map((r, i) => (i === index ? value : r)), reasonsAr: arabic });
  const setArabicAt = (index, value) =>
    onChange({ reasons, reasonsAr: arabic.map((a, i) => (i === index ? value : a)) });
  const removeAt = (index) =>
    onChange({ reasons: reasons.filter((_, i) => i !== index), reasonsAr: arabic.filter((_, i) => i !== index) });
  // a blank choice, or a repeat of an earlier one
  const same = (r) => r.trim().toLowerCase();
  const isBad = (index) =>
    Boolean(problem) && (!same(reasons[index]) || reasons.findIndex((r) => same(r) === same(reasons[index])) !== index);
  return (
    <div className="q-reasons">
      {reasons.length > 0 ? (
        <>
          <div className="q-reason-cols" aria-hidden="true">
            <span>ENGLISH</span>
            <span>ARABIC (OPTIONAL)</span>
          </div>
          <ol className="q-reason-list" aria-label={`“What was wrong?” choices for ${question.short || question.label}`}>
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
                <input
                  className="q-reason-ar"
                  value={arabic[index]}
                  maxLength={REASON_MAX}
                  dir="rtl"
                  lang="ar"
                  placeholder="بالعربية"
                  aria-label={`Choice ${index + 1} in Arabic`}
                  onChange={(event) => setArabicAt(index, event.target.value)}
                />
                <button
                  type="button"
                  className="set-inline-btn"
                  aria-label={`Remove “${reason.trim() || `choice ${index + 1}`}”`}
                  title="Remove"
                  onClick={() => removeAt(index)}
                >
                  <Icon name="trash" size={15} />
                </button>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="q-empty">No dropdown for this question yet. Add a choice to show one after a low rating.</p>
      )}
      {problem && <p className="set-hint error">{problem}</p>}
      <button
        type="button"
        className="tbtn with-icon q-reason-add"
        disabled={reasons.length >= REASONS_MAX}
        title={reasons.length >= REASONS_MAX ? `Up to ${REASONS_MAX} choices` : "Add a choice"}
        onClick={() => onChange({ reasons: [...reasons, ""], reasonsAr: [...arabic, ""] })}
      >
        <Icon name="plus" size={15} />
        ADD A CHOICE
      </button>
    </div>
  );
}

// One part of the editor: a title, a line about it, and its boxes.
export function Group({ id, title, text, children }) {
  return (
    <section className="q-group" aria-labelledby={id}>
      <header className="q-group-head">
        <h4 id={id}>{title}</h4>
        {text && <p>{text}</p>}
      </header>
      {children}
    </section>
  );
}

// The editor of the question picked in Settings > Questions: its wording (English, Arabic, short name), icon,
// "What was wrong?" choices and required switch, with ↑ / ↓ to change its place. onDelete: an added question's DELETE.
export default function QuestionCard({ question, index, count, edited, onChange, onMove, onDelete, ...panel }) {
  const problems = questionProblems(question);
  const set = (changes) => onChange({ ...question, ...changes });
  const id = (part) => `q-${question.key}-${part}`;
  return (
    <article className={edited ? "panel set-card q-card edited" : "panel set-card q-card"} {...panel}>
      <header className="q-card-head">
        <span className="q-num" aria-hidden="true">
          {index + 1}
        </span>
        <div className="q-card-title">
          <b>{question.label.trim() || "Untitled question"}</b>
          <small>
            {edited ? <span className="q-edited">Not saved yet</span> : null}
            Question {index + 1} of {count} · {onDelete ? "added · " : ""}saved in the <code>{question.key}</code> column
          </small>
        </div>
        {onDelete && (
          <button type="button" className="lnk-btn danger" onClick={onDelete}>
            <Icon name="trash" size={14} /> DELETE
          </button>
        )}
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

      <Group id={id("words")} title="Wording" text="What customers read above the stars. Empty Arabic: the English shows in AR too.">
        <div className="q-fields">
          <TextField
            label="Question"
            value={question.label}
            maxLength={LABEL_MAX}
            onChange={(event) => set({ label: event.target.value })}
            error={problems.label}
            hint={`${question.label.length}/${LABEL_MAX}`}
          />
          <TextField
            label="Question in Arabic"
            value={question.labelAr || ""}
            maxLength={LABEL_MAX}
            dir="rtl"
            lang="ar"
            placeholder={question.label.trim() || "السؤال بالعربية"}
            onChange={(event) => set({ labelAr: event.target.value })}
            hint={`${(question.labelAr || "").length}/${LABEL_MAX}`}
          />
          <TextField
            label="Short name"
            value={question.short}
            maxLength={SHORT_MAX}
            onChange={(event) => set({ short: event.target.value })}
            error={problems.short}
            hint="Where space is tight: Follow-up and the calendar."
          />
        </div>
      </Group>

      <Group id={id("icon")} title="Icon" text="Shown before the question.">
        <div className="icon-pick" role="radiogroup" aria-labelledby={id("icon")}>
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
      </Group>

      <Group
        id={id("why")}
        title="“What was wrong?” choices"
        text={`A dropdown under the question when it's rated ${LOW_RATING_MAX} ★ or less. “Other” is always added last and opens “Tell us more”.`}
      >
        <ReasonsEditor question={question} onChange={set} />
      </Group>

      <Group id={id("answer")} title="Answer">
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
      </Group>
    </article>
  );
}
