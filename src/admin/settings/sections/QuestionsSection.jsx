import { useState } from "react";
import Icon from "../../../ui/Icon";
import { LOW_RATING_MAX } from "../../../config/settings";
import { fileQuestions, sameAsFile, toSaved } from "../../../core/questions";
import { isMissingSetup } from "../../../core/branches";
import Notice from "../components/Notice";
import QuestionCard, { questionProblems } from "../components/QuestionCard";
import SectionHead from "../components/SectionHead";
import { DatabaseSetup } from "../components/SetupNotices";

const sameQuestion = (a, b) => JSON.stringify(toSaved([a])) === JSON.stringify(toSaved([b]));

function saveErrorMessage(error) {
  if (isMissingSetup(error)) return "The database needs its one-time update first (see above).";
  if (error?.code === "42501" || /row-level security/i.test(error?.message || "")) {
    return "Only admins can change the questions. Sign out and in again if you were just made admin.";
  }
  return error?.message || "Couldn't save. Please try again.";
}

// The rating page's questions as customers will see them, updating while the admin types.
function Preview({ questions }) {
  return (
    <aside className="q-preview" aria-label="Preview of the rating page">
      <p className="set-label">What customers see</p>
      <div className="q-phone">
        <p className="q-phone-script">Your opinion matters!</p>
        {questions.map((q) => (
          <div className="q-phone-row" key={q.key}>
            <p>
              {q.icon && <Icon name={q.icon} size={15} />}
              <span>{q.label.trim() || "…"}</span>
              {!q.required && <small>optional</small>}
            </p>
            <div className="q-phone-stars" aria-hidden="true">
              ★★★★★
            </div>
            {q.reasons?.some((r) => r.trim()) && (
              <p className="q-phone-why" title={`Shown when rated ${LOW_RATING_MAX} ★ or less`}>
                <span>What was wrong?</span>
                <Icon name="chevronDown" size={13} />
              </p>
            )}
          </div>
        ))}
      </div>
      <p className="set-hint">Every branch&apos;s rating page uses these questions.</p>
    </aside>
  );
}

// QUESTIONS: reword, reorder, change the icon and required / optional of the rating page's questions.
// Saved for the whole company (every branch), shown to customers straight away.
export default function QuestionsSection({ questions, notify }) {
  const { loading, error, missing, saved, draft, dirty, setDraft, discard, save } = questions;
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  if (loading) return <div className="panel set-card sk-card" aria-label="Loading" />;
  if (error) return <p className="set-result error">Couldn&apos;t load the questions: {error}</p>;

  const savedByKey = new Map(saved.map((q, i) => [q.key, { q, i }]));
  const editedAt = (q, i) => {
    const before = savedByKey.get(q.key);
    return !before || before.i !== i || !sameQuestion(before.q, q);
  };
  const invalid = draft.some((q) => {
    const p = questionProblems(q);
    return p.label || p.short || p.reasons;
  });
  const isOriginal = sameAsFile(draft);

  const change = (index, next) => setDraft((list) => list.map((q, i) => (i === index ? next : q)));
  const move = (index, step) =>
    setDraft((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      next.splice(index + step, 0, item);
      return next;
    });

  async function handleSave() {
    if (invalid) return setSaveError("Fill in the highlighted boxes first.");
    setSaving(true);
    setSaveError("");
    const { error: problem } = await save(draft);
    setSaving(false);
    if (problem) return setSaveError(saveErrorMessage(problem));
    notify("Questions saved. Customers see them now.");
  }

  return (
    <>
      <SectionHead
        icon="chat"
        title="Questions"
        text="Change how the rating page's questions read: wording, order, icon, whether customers must answer, and the “What was wrong?” choices shown after a low rating. Saved changes show on every branch straight away."
        action={
          <button
            type="button"
            className="tbtn with-icon"
            disabled={isOriginal}
            title={isOriginal ? "The questions already read as originally set up" : "Go back to the original wording"}
            onClick={() => {
              setSaveError("");
              setDraft(fileQuestions());
            }}
          >
            <Icon name="undo" size={15} />
            ORIGINAL WORDING
          </button>
        }
      />

      {missing && <DatabaseSetup />}

      <div className="q-layout">
        <Preview questions={draft} />
        <div className="q-list">
          {draft.map((question, index) => (
            <QuestionCard
              key={question.key}
              question={question}
              index={index}
              count={draft.length}
              edited={editedAt(question, index)}
              onChange={(next) => change(index, next)}
              onMove={(step) => move(index, step)}
            />
          ))}
          <Notice tone="info" title="Adding or removing a question">
            Each question keeps its ratings in its own database column, so adding or removing one is a change to
            the code (<code>src/config/questions.js</code>) and the database, not something done here.
          </Notice>
        </div>
      </div>

      {(dirty || saveError) && (
        <div className="q-savebar" role="region" aria-label="Unsaved changes">
          <span className={saveError ? "q-savebar-text error" : "q-savebar-text"}>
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
