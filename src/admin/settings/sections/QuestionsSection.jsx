import { useEffect, useState } from "react";
import Icon from "../../../ui/Icon";
import { LOW_RATING_MAX } from "../../../config/settings";
import { QUESTIONS_MAX, fileQuestions, isAdded, newQuestion, sameAsFile, toSaved } from "../../../core/questions";
import { countRatings } from "../../../core/reviews";
import Modal from "../../shell/Modal";
import { SETTINGS, isMissingSetup, saveErrorText } from "../../../errors";
import QuestionCard, { questionProblems } from "../components/QuestionCard";
import FieldCard, { fieldProblem } from "../components/FieldCard";
import {
  CUSTOM_ICON,
  CUSTOM_MAX,
  newFieldKey,
  sameFields,
} from "../../../core/fields";
import SectionHead from "../components/SectionHead";
import { DatabaseSetup } from "../components/SetupNotices";

const sameQuestion = (a, b) =>
  JSON.stringify(toSaved([a])) === JSON.stringify(toSaved([b]));

const saveErrorMessage = (error) => saveErrorText(error, "the questions");

// The boxes under the questions (core/fields.js) are picked in the same list, as "field:<key>".
const fieldPick = (key) => `field:${key}`;

// The rating page's questions as customers will see them, updating while the admin types.
// current: the question being edited (lit); onPick(key): picks a question by clicking it.
function Preview({ questions, fields, current, onPick }) {
  return (
    <aside className="q-preview" aria-label="Preview of the rating page">
      <p className="set-label">What customers see</p>
      <div className="q-phone">
        <p className="q-phone-script">Your opinion matters!</p>
        {questions.map((q) => (
          <div
            className={q.key === current ? "q-phone-row on" : "q-phone-row"}
            key={q.key}
            onClick={() => onPick(q.key)}
          >
            <p>
              {q.icon && <Icon name={q.icon} size={15} />}
              <span>{q.label.trim() || "…"}</span>
              {!q.required && <small>optional</small>}
            </p>
            <div className="q-phone-stars" aria-hidden="true">
              ★★★★★
            </div>
            {q.reasons?.some((r) => r.trim()) && (
              <p
                className="q-phone-why"
                title={`Shown when rated ${LOW_RATING_MAX} ★ or less`}
              >
                <span>What was wrong?</span>
                <Icon name="chevronDown" size={13} />
              </p>
            )}
          </div>
        ))}
        {fields
          .filter((f) => f.shown !== false)
          .map((f) => (
            <div
              className={
                fieldPick(f.key) === current
                  ? "q-phone-row q-phone-field on"
                  : "q-phone-row q-phone-field"
              }
              key={f.key}
              onClick={() => onPick(fieldPick(f.key))}
            >
              <p>
                <Icon name={f.icon} size={15} />
                <span>{f.label.trim() || "…"}</span>
                <small>{f.required ? "required" : "optional"}</small>
              </p>
            </div>
          ))}
      </div>
      <p className="set-hint">
        Every branch&apos;s rating page uses these questions and boxes.
      </p>
    </aside>
  );
}

// DELETE on an added question that is saved: how many customers rated it, and that deleting it erases those ratings
// when the questions are saved. Owners can't delete one that has ratings (supabase/roles.sql).
function DeleteQuestionModal({ question, isAdmin, onClose, onDelete }) {
  const [count, setCount] = useState(null); // null while counting
  const [error, setError] = useState("");
  useEffect(() => {
    countRatings(question.key).then(({ count: n, error: problem }) => (problem ? setError(problem.message) : setCount(n || 0)));
  }, [question.key]);
  const name = question.label.trim() || "this question";
  const blocked = !isAdmin && count > 0;
  return (
    <Modal title={blocked ? "Only an admin can delete it" : "Delete this question?"} onClose={onClose}>
      <p className="set-desc">
        {error
          ? error
          : count === null
            ? "Checking its ratings…"
            : count === 0
              ? <>Nobody has rated <b>{name}</b> yet. It leaves the rating page when you save.</>
              : blocked
                ? <>Customers rated <b>{name}</b> {count} {count === 1 ? "time" : "times"}. Deleting it erases those ratings, so only an admin can.</>
                : <>Customers rated <b>{name}</b> {count} {count === 1 ? "time" : "times"}. When you save, those ratings are erased for good (the reviews themselves stay), so a question added later starts clean.</>}
      </p>
      <div className="set-actions end">
        <button type="button" className="tbtn" onClick={onClose}>
          {blocked ? "OK" : "CANCEL"}
        </button>
        {!blocked && (
          <button type="button" className="tbtn with-icon danger-btn" disabled={count === null || Boolean(error)} onClick={onDelete}>
            <Icon name="trash" size={15} />
            DELETE QUESTION
          </button>
        )}
      </div>
    </Modal>
  );
}

// The questions in order, one picked: its number, icon, name, required / optional and how many choices it has.
// A dot marks one with unsaved changes, red one with a box to fix. ↑ / ↓ move between them.
// ADD QUESTION under them (up to QUESTIONS_MAX). Then the boxes (core/fields.js): required / optional / deleted, and
// ADD BOX.
function QuestionList({
  questions,
  fields,
  fieldEdited,
  current,
  editedAt,
  onPick,
  onAddQuestion,
  onAdd,
}) {
  const keys = [
    ...questions.map((q) => q.key),
    ...fields.map((f) => fieldPick(f.key)),
  ];
  const added = fields.filter((f) => f.custom).length;
  const at = keys.indexOf(current);
  function onKeyDown(event) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (at + step + keys.length) % keys.length;
    onPick(keys[next]);
    event.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus();
  }
  return (
    <div
      className="q-nav"
      role="tablist"
      aria-orientation="vertical"
      aria-label="Questions"
      onKeyDown={onKeyDown}
    >
      {questions.map((q, index) => {
        const on = q.key === current;
        const p = questionProblems(q);
        const bad = Boolean(p.label || p.short || p.reasons);
        const edited = editedAt(q, index);
        const choices = (q.reasons || []).filter((r) => r.trim()).length;
        return (
          <button
            key={q.key}
            type="button"
            role="tab"
            id={`q-tab-${q.key}`}
            aria-selected={on}
            aria-controls="q-editor"
            tabIndex={on ? 0 : -1}
            className={["q-nav-item", bad && "invalid", edited && "edited"]
              .filter(Boolean)
              .join(" ")}
            onClick={() => onPick(q.key)}
          >
            <span className="q-nav-num">{index + 1}</span>
            <span className="q-nav-text">
              <b>
                {q.icon && <Icon name={q.icon} size={14} />}
                <span>{q.label.trim() || "Untitled question"}</span>
              </b>
              <small>
                {q.required ? "Required" : "Optional"}
                {choices > 0 &&
                  ` · ${choices} choice${choices === 1 ? "" : "s"}`}
              </small>
            </span>
            {(bad || edited) && (
              <span
                className="q-nav-dot"
                title={bad ? "Has a box to fix" : "Not saved yet"}
                aria-label={bad ? "Has a box to fix" : "Not saved yet"}
              />
            )}
          </button>
        );
      })}
      <button
        type="button"
        className="tbtn with-icon q-add-field"
        disabled={questions.length >= QUESTIONS_MAX}
        title={
          questions.length >= QUESTIONS_MAX
            ? `Up to ${QUESTIONS_MAX} questions`
            : "Add a question customers rate with stars"
        }
        onClick={onAddQuestion}
      >
        <Icon name="plus" size={15} />
        ADD QUESTION
      </button>
      <p className="set-label q-nav-label">Boxes on the rating page</p>
      {fields.map((f) => {
        const on = fieldPick(f.key) === current;
        const edited = fieldEdited(f);
        const bad = Boolean(fieldProblem(f));
        const gone = f.shown === false;
        return (
          <button
            key={f.key}
            type="button"
            role="tab"
            id={`q-tab-${fieldPick(f.key).replace(":", "-")}`}
            aria-selected={on}
            aria-controls="q-editor"
            tabIndex={on ? 0 : -1}
            className={[
              "q-nav-item",
              bad && "invalid",
              edited && "edited",
              gone && "gone",
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={() => onPick(fieldPick(f.key))}
          >
            <span className="q-nav-num" aria-hidden="true">
              <Icon name={f.icon} size={13} />
            </span>
            <span className="q-nav-text">
              <b>
                <span>{f.label.trim() || "New box"}</span>
              </b>
              <small>
                {gone ? "Deleted" : f.required ? "Required" : "Optional"}
              </small>
            </span>
            {(bad || edited) && (
              <span
                className="q-nav-dot"
                title={bad ? "Has a box to fix" : "Not saved yet"}
                aria-label={bad ? "Has a box to fix" : "Not saved yet"}
              />
            )}
          </button>
        );
      })}
      <button
        type="button"
        className="tbtn with-icon q-add-field"
        disabled={added >= CUSTOM_MAX}
        title={
          added >= CUSTOM_MAX
            ? `Up to ${CUSTOM_MAX} boxes of your own`
            : "Add a box under “Tell us more”"
        }
        onClick={onAdd}
      >
        <Icon name="plus" size={15} />
        ADD BOX
      </button>
    </div>
  );
}

// QUESTIONS: reword, reorder, change the icon and required / optional of the rating page's questions, add up to 2 more
// (DELETE erases an added one's ratings on save; owners only while it has none), and make
// the boxes under them (order, "Tell us more", name, phone and the admin's own): reword, required / optional,
// delete (a built-in one is hidden, RESTORE brings it back), ADD BOX.
// Saved for the whole company (every branch), shown to customers straight away. The list of questions on the left,
// the picked one's editor in the middle and the rating page's preview on the right (under the list on smaller
// screens).
// isAdmin: false for owners.
export default function QuestionsSection({ questions, isAdmin, notify }) {
  const {
    loading,
    error,
    missing,
    saved,
    draft,
    savedFields,
    fields,
    dirty,
    setDraft,
    setFields,
    discard,
    save,
  } = questions;
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [picked, setPicked] = useState(null); // the key of the question being edited
  const [deleting, setDeleting] = useState(null); // the saved added question DELETE was clicked on

  if (loading)
    return <div className="panel set-card sk-card" aria-label="Loading" />;
  if (error)
    return (
      <p className="set-result error">
        {SETTINGS.loadFailed("the questions", error)}
      </p>
    );

  const savedByKey = new Map(saved.map((q, i) => [q.key, { q, i }]));
  const editedAt = (q, i) => {
    const before = savedByKey.get(q.key);
    return !before || before.i !== i || !sameQuestion(before.q, q);
  };
  const invalid = draft.some((q) => {
    const p = questionProblems(q);
    return p.label || p.short || p.reasons;
  });
  const isOriginal = sameAsFile(draft.filter((q) => !isAdded(q.key)));
  const field = fields.find((f) => fieldPick(f.key) === picked);
  const fieldEdited = (f) => {
    const before = savedFields.find((s) => s.key === f.key);
    return !before || !sameFields([before], [f]);
  };
  const fieldsInvalid = fields.some((f) => fieldProblem(f));
  const changeField = (next) =>
    setFields((list) => list.map((f) => (f.key === next.key ? next : f)));
  function addField() {
    const key = newFieldKey();
    setFields((list) => [
      ...list,
      {
        key,
        label: "",
        labelAr: "",
        icon: CUSTOM_ICON,
        required: false,
        shown: true,
        custom: true,
      },
    ]);
    setPicked(fieldPick(key));
  }
  function deleteField(f) {
    if (f.custom) {
      setFields((list) => list.filter((x) => x.key !== f.key));
      setPicked(null);
    } else changeField({ ...f, shown: false });
  }
  const index = Math.max(
    0,
    draft.findIndex((q) => q.key === picked),
  );
  const question = field ? null : draft[index];
  const current = field ? picked : question?.key;

  function addQuestion() {
    const next = newQuestion(draft);
    setDraft((list) => [...list, next]);
    setPicked(next.key);
  }
  const removeQuestion = (key) => {
    setDraft((list) => list.filter((q) => q.key !== key));
    setPicked(null);
    setDeleting(null);
  };
  const deleteQuestion = (q) => (q.fresh || !savedByKey.has(q.key) ? removeQuestion(q.key) : setDeleting(q));

  const change = (index, next) =>
    setDraft((list) => list.map((q, i) => (i === index ? next : q)));
  const move = (index, step) =>
    setDraft((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      next.splice(index + step, 0, item);
      return next;
    });

  async function handleSave() {
    if (fieldsInvalid) {
      setPicked(fieldPick(fields.find((f) => fieldProblem(f)).key));
      return setSaveError("Fill in the highlighted boxes first.");
    }
    if (invalid) {
      const first = draft.find((q) => {
        const p = questionProblems(q);
        return p.label || p.short || p.reasons;
      });
      setPicked(first.key);
      return setSaveError("Fill in the highlighted boxes first.");
    }
    setSaving(true);
    setSaveError("");
    const { error: problem } = await save(draft, fields);
    setSaving(false);
    if (problem) return setSaveError(saveErrorMessage(problem));
    notify("Questions saved. Customers see them now.");
  }

  return (
    <>
      <SectionHead
        action={
          <button
            type="button"
            className="tbtn with-icon"
            disabled={isOriginal}
            title={
              isOriginal
                ? "The questions already read as originally set up"
                : "Go back to the original wording"
            }
            onClick={() => {
              setSaveError("");
              setDraft([...fileQuestions(), ...draft.filter((q) => isAdded(q.key))]);
            }}
          >
            <Icon name="undo" size={15} />
            ORIGINAL WORDING
          </button>
        }
      />

      {missing && <DatabaseSetup />}

      <div className="q-layout q-master">
        <div className="q-side">
          <p className="set-label">Questions on the rating page</p>
          <QuestionList
            questions={draft}
            fields={fields}
            fieldEdited={fieldEdited}
            current={current}
            editedAt={editedAt}
            onPick={setPicked}
            onAddQuestion={addQuestion}
            onAdd={addField}
          />
        </div>
        {question && (
          <QuestionCard
            key={question.key}
            id="q-editor"
            role="tabpanel"
            aria-labelledby={`q-tab-${question.key}`}
            question={question}
            index={index}
            count={draft.length}
            edited={editedAt(question, index)}
            onChange={(next) => change(index, next)}
            onMove={(step) => move(index, step)}
            onDelete={isAdded(question.key) ? () => deleteQuestion(question) : null}
          />
        )}
        {field && (
          <FieldCard
            key={field.key}
            id="q-editor"
            role="tabpanel"
            aria-labelledby={`q-tab-${picked.replace(":", "-")}`}
            field={field}
            edited={fieldEdited(field)}
            onChange={changeField}
            onDelete={() => deleteField(field)}
          />
        )}
        <Preview
          questions={draft}
          fields={fields}
          current={current}
          onPick={setPicked}
        />
      </div>

      {deleting && (
        <DeleteQuestionModal
          question={deleting}
          isAdmin={isAdmin}
          onClose={() => setDeleting(null)}
          onDelete={() => removeQuestion(deleting.key)}
        />
      )}

      {(dirty || saveError) && (
        <div className="q-savebar" role="region" aria-label="Unsaved changes">
          <span
            className={saveError ? "q-savebar-text error" : "q-savebar-text"}
          >
            <Icon name={saveError ? "alert" : "edit"} size={16} />
            {saveError || "You have unsaved changes"}
          </span>
          <div className="q-savebar-actions">
            <button
              type="button"
              className="tbtn"
              disabled={saving || !dirty}
              onClick={() => {
                setSaveError("");
                discard();
              }}
            >
              DISCARD
            </button>
            <button
              type="button"
              className="tbtn with-icon primary"
              disabled={saving || missing || !dirty}
              onClick={handleSave}
            >
              <Icon name="check" size={15} />
              {saving ? "SAVING…" : "SAVE CHANGES"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
