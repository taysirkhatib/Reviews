import Icon from "../../../ui/Icon";
import { FIELD_LABEL_MAX } from "../../../core/fields";
import { TextField } from "./Fields";
import { Group } from "./QuestionCard";

const NOTES = {
  order:
    "A one-line box under the questions. Saved in the order_details column.",
  comment:
    "The big box under the order. Picking “Other” under “What was wrong?” also leads here.",
  name: "Shows once the last question is rated.",
  phone:
    "Shows once the last question is rated. Only numbers can be typed (and a + for the country code). The Customers page is made from these numbers.",
};

// What's wrong with a box before it can be saved ("" = nothing).
export const fieldProblem = (field) =>
  field.label.trim() ? "" : "Write what the box asks.";

// The editor of one box under the questions (core/fields.js), picked in Settings > Questions: its wording in
// English and Arabic, required or optional, and DELETE (a built-in box is only hidden, RESTORE brings it back;
// an added box goes).
export default function FieldCard({
  field,
  edited,
  onChange,
  onDelete,
  ...panel
}) {
  const id = (part) => `f-${field.key}-${part}`;
  const set = (changes) => onChange({ ...field, ...changes });
  const problem = fieldProblem(field);
  const hidden = !field.custom && field.shown === false;
  return (
    <article
      className={
        edited ? "panel set-card q-card edited" : "panel set-card q-card"
      }
      {...panel}
    >
      <header className="q-card-head">
        <span className="q-num" aria-hidden="true">
          <Icon name={field.icon} size={16} />
        </span>
        <div className="q-card-title">
          <b>{field.label.trim() || "New box"}</b>
          <small>
            {edited ? <span className="q-edited">Not saved yet</span> : null}
            {field.custom
              ? "Your own box · answers saved with the review"
              : "Built-in box"}
            {hidden && " · deleted from the rating page"}
          </small>
        </div>
        {!hidden && (
          <button type="button" className="lnk-btn danger" onClick={onDelete}>
            <Icon name="trash" size={14} /> DELETE
          </button>
        )}
      </header>

      {hidden ? (
        <Group
          id={id("gone")}
          title="Deleted"
          text="Customers don't see this box. Answers already saved stay in the reviews."
        >
          <button
            type="button"
            className="tbtn with-icon"
            onClick={() => set({ shown: true })}
          >
            <Icon name="undo" size={15} />
            RESTORE
          </button>
        </Group>
      ) : (
        <>
          <Group
            id={id("words")}
            title="Wording"
            text={
              field.custom
                ? "A one-line box under “Tell us more”. Empty Arabic: the English shows in AR too."
                : `${NOTES[field.key]} Empty Arabic: the English shows in AR too.`
            }
          >
            <div className="q-fields">
              <TextField
                label="Box text"
                value={field.label}
                maxLength={FIELD_LABEL_MAX}
                placeholder="e.g. Your table number"
                onChange={(event) => set({ label: event.target.value })}
                error={problem}
                hint={`${field.label.length}/${FIELD_LABEL_MAX}`}
              />
              <TextField
                label="Box text in Arabic"
                value={field.labelAr || ""}
                maxLength={FIELD_LABEL_MAX}
                dir="rtl"
                lang="ar"
                placeholder={field.label.trim() || "النص بالعربية"}
                onChange={(event) => set({ labelAr: event.target.value })}
                hint={`${(field.labelAr || "").length}/${FIELD_LABEL_MAX}`}
              />
            </div>
          </Group>

          <Group id={id("answer")} title="Answer">
            <label className="set-switch">
              <input
                type="checkbox"
                checked={Boolean(field.required)}
                onChange={(event) => set({ required: event.target.checked })}
              />
              <span className="switch" aria-hidden="true" />
              <span>
                <b>Required</b>
                <small>
                  {field.required
                    ? "Customers must fill it in before they can send."
                    : "Customers can leave it empty."}
                </small>
              </span>
            </label>
          </Group>
        </>
      )}
    </article>
  );
}
