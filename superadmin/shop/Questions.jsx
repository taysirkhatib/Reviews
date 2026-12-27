import { useRef, useState } from "react";
import { newQuestion, toSaved } from "../../src/core/questions";
import { newFieldKey, toSavedFields } from "../../src/core/fields";
import { ADDED_KEYS, CUSTOM_MAX, FIELD_LABEL_MAX, LABEL_MAX, QUESTION_ICONS, REASON_MAX, REASONS_MAX, SHORT_MAX } from "../lib/choices";
import { useSummary } from "../lib/data";
import { today } from "../lib/days";
import { usePick } from "../lib/picks";
import { originalQuestions, readShopFields } from "../lib/start";
import { num } from "../lib/text";
import { Field, Group, Input, Toggle } from "../ui/Form";
import Icon from "../ui/Icon";
import { Button, Card, IconButton } from "../ui/Parts";
import { confirm } from "../ui/Popup";
import { changedBy, Editor, useDraft, useSettings } from "./draft";
import { inPageOrder, Phone, RatingPage } from "./Preview";
import { PartHead } from "./parts";
import { languageSeg } from "./Words";

// RATING PAGE > QUESTIONS: the star questions, their "What was wrong?" choices, and the boxes under them
export default function Questions({ shop }) {
  const { data, settings, waiting } = useSettings(shop);
  return (
    <>
      <PartHead shop={shop} section="questions">
        {changedBy(data?.changed.questions)}
      </PartHead>
      {waiting || <QuestionsEditor shop={shop} settings={settings} at={data.now} />}
    </>
  );
}

const blank = (list) => list.some((item) => !item.label.trim());
const swap = (list, i, k) => list.map((item, at) => (at === i ? list[k] : at === k ? list[i] : item));

function QuestionsEditor({ shop, settings, at }) {
  const draft = useDraft({
    shop,
    part: "questions",
    saved: { questions: settings.questions, fields: settings.fields },
    at,
    send: (v) => ({ questions: toSaved(v.questions.map((q) => ({ ...q, short: q.short.trim() || q.label.trim().slice(0, SHORT_MAX) }))), fields: toSavedFields(v.fields) }),
    problem: (v) => (blank(v.questions) ? "A question has no words in English" : blank(v.fields) ? "A box has no words in English" : ""),
  });
  const { questions, fields } = draft.v;
  const [lang, setLang] = usePick("preview/lang", "en");
  const [open, setOpen] = useState(""); // the question whose choices are shown
  const added = useRef(""); // a box added just now: it gets the cursor
  const ratings = useSummary(shop, "2000-01-01", today(), "all").data?.questions;

  const setQuestions = (change) => draft.set((old) => ({ questions: change(old.questions) }));
  const setFields = (change) => draft.set((old) => ({ fields: change(old.fields) }));
  const changeField = (key, more) => setFields((list) => list.map((f) => (f.key === key ? { ...f, ...more } : f)));

  function addQuestion() {
    const question = { ...newQuestion(questions), required: false };
    setQuestions((list) => [...list, question]);
    setOpen(question.key);
  }
  function addBox() {
    const key = newFieldKey();
    added.current = key;
    setFields((list) => [...list, { key, label: "", labelAr: "", icon: "edit", required: false, shown: true, custom: true }]);
  }
  // deleting a question also erases the ratings it got
  function askDelete(question) {
    const drop = () => setQuestions((list) => list.filter((q) => q.key !== question.key));
    const n = question.fresh ? 0 : ratings?.[question.key]?.[1];
    if (n === 0 || (ratings && !n)) return drop();
    confirm({
      title: `Delete “${question.label}”?`,
      text: `${n ? `Guests rated it ${num(n)} ${n === 1 ? "time" : "times"}. Those ratings` : "The ratings it got"} are deleted when you save. The reviews themselves stay.`,
      yes: "Delete question",
      red: true,
      work: async () => drop(),
    });
  }

  return (
    <Editor
      draft={draft}
      acts={languageSeg(lang, setLang)}
      preview={
        <Phone look={settings.look} effect={settings.effect} slug={shop.slug}>
          <RatingPage settings={{ ...settings, questions, fields }} name={shop.name} lang={lang} />
        </Phone>
      }
    >
      <Card
        className="flush"
        title="Star questions"
        acts={
          <Button kind="line small" icon="plus" disabled={ADDED_KEYS.every((key) => questions.some((q) => q.key === key))} onClick={addQuestion}>
            Add a question
          </Button>
        }
      >
        <ol className="qs">
          {questions.map((q, i) => (
            <Question
              key={q.key}
              question={q}
              open={open === q.key}
              onOpen={() => setOpen(open === q.key ? "" : q.key)}
              onUp={i > 0 && (() => setQuestions((list) => swap(list, i, i - 1)))}
              onDown={i < questions.length - 1 && (() => setQuestions((list) => swap(list, i, i + 1)))}
              onChange={(more) => setQuestions((list) => list.map((item) => (item.key === q.key ? { ...item, ...more } : item)))}
              onDelete={ADDED_KEYS.includes(q.key) && (() => askDelete(q))}
            />
          ))}
        </ol>
      </Card>
      <Card
        className="flush"
        title="Boxes under the questions"
        acts={
          <Button kind="line small" icon="plus" disabled={fields.filter((f) => f.custom).length >= CUSTOM_MAX} onClick={addBox}>
            Add a box
          </Button>
        }
      >
        <ul className="boxes">
          {inPageOrder(fields).map((f) => (
            <li key={f.key} className={f.shown ? "" : "off"}>
              <div className="grid2">
                <Input aria-label="Box in English" maxLength={FIELD_LABEL_MAX} autoFocus={added.current === f.key} value={f.label} onFocus={() => setLang("en")} onChange={(label) => changeField(f.key, { label })} />
                <Input aria-label="Box in Arabic" dir="rtl" lang="ar" maxLength={FIELD_LABEL_MAX} value={f.labelAr} onFocus={() => setLang("ar")} onChange={(labelAr) => changeField(f.key, { labelAr })} />
              </div>
              <Toggle on={f.shown} title="Show" onChange={(shown) => changeField(f.key, { shown })} />
              <Toggle on={f.required} title="Required" disabled={!f.shown} onChange={(required) => changeField(f.key, { required })} />
              {f.custom && <IconButton icon="trash" label={`Delete the box ${f.label}`} onClick={() => setFields((list) => list.filter((item) => item.key !== f.key))} />}
            </li>
          ))}
        </ul>
      </Card>
      <p>
        <Button
          kind="line"
          icon="undo"
          onClick={() => draft.set({ questions: [...originalQuestions(shop), ...questions.filter((q) => ADDED_KEYS.includes(q.key))], fields: [...readShopFields(shop.slug, null), ...fields.filter((f) => f.custom)] })}
        >
          Original wording
        </Button>
      </p>
    </Editor>
  );
}

function Question({ question: q, open, onOpen, onUp, onDown, onChange, onDelete }) {
  return (
    <li className={open ? "open" : ""}>
      <div className="q-line">
        <Icon name={q.icon || "star"} size={18} />
        <button type="button" className="q-name" aria-expanded={open} onClick={onOpen}>
          <b>{q.label || "New question"}</b>
          {q.labelAr.trim() ? (
            <small dir="rtl" lang="ar">
              {q.labelAr}
            </small>
          ) : (
            <small className="hint">No Arabic yet</small>
          )}
        </button>
        <IconButton icon="up" label="Move up" disabled={!onUp} onClick={onUp || undefined} />
        <IconButton icon="down" label="Move down" disabled={!onDown} onClick={onDown || undefined} />
        <IconButton icon={open ? "close" : "edit"} label={open ? "Close" : "Change"} onClick={onOpen} />
      </div>
      {open && (
        <div className="q-body">
          <div className="grid2">
            <Field label="English">
              <Input maxLength={LABEL_MAX} autoFocus={q.fresh} value={q.label} onChange={(label) => onChange({ label })} />
            </Field>
            <Field label="Arabic">
              <Input dir="rtl" lang="ar" maxLength={LABEL_MAX} value={q.labelAr} onChange={(labelAr) => onChange({ labelAr })} />
            </Field>
            <Field label="Short name">
              <Input maxLength={SHORT_MAX} value={q.short} onChange={(short) => onChange({ short })} />
            </Field>
            <Group label="Icon" className="all-row">
              <div className="icons" role="group" aria-label="Icon">
                {QUESTION_ICONS.map((name) => (
                  <button key={name} type="button" aria-pressed={q.icon === name} aria-label={name} onClick={() => onChange({ icon: name })}>
                    <Icon name={name} size={18} />
                  </button>
                ))}
              </div>
            </Group>
          </div>
          <Toggle on={q.required} title="Required" onChange={(required) => onChange({ required })} />
          <Reasons question={q} onChange={onChange} />
          {onDelete && (
            <p>
              <Button kind="line small danger" onClick={onDelete}>
                Delete this question
              </Button>
            </p>
          )}
        </div>
      )}
    </li>
  );
}

// the choices under "What was wrong?" after a low rating; "Other" always follows them on the page
function Reasons({ question: { reasons, reasonsAr }, onChange }) {
  const [form, setForm] = useState({ en: "", ar: "" });
  const en = form.en.trim();
  const free = en && reasons.length < REASONS_MAX && ![...reasons, "Other"].some((r) => r.toLowerCase() === en.toLowerCase());
  function add(event) {
    event.preventDefault();
    if (!free) return;
    onChange({ reasons: [...reasons, en], reasonsAr: [...reasonsAr, form.ar.trim()] });
    setForm({ en: "", ar: "" });
  }
  const drop = (i) => onChange({ reasons: reasons.filter((_, k) => k !== i), reasonsAr: reasonsAr.filter((_, k) => k !== i) });
  return (
    <Group label="“What was wrong?” after a low rating">
      <ul className="chips">
        {reasons.map((reason, i) => (
          <li key={reason}>
            {reason}
            {reasonsAr[i] && (
              <span lang="ar" dir="rtl">
                {reasonsAr[i]}
              </span>
            )}
            <button type="button" aria-label={`Remove ${reason}`} onClick={() => drop(i)}>
              <Icon name="close" size={13} />
            </button>
          </li>
        ))}
      </ul>
      {reasons.length < REASONS_MAX && (
        <form className="add-reason" onSubmit={add}>
          <Input placeholder="New choice" aria-label="New choice in English" maxLength={REASON_MAX} value={form.en} onChange={(v) => setForm({ ...form, en: v })} />
          <Input placeholder="بالعربية" aria-label="New choice in Arabic" dir="rtl" lang="ar" maxLength={REASON_MAX} value={form.ar} onChange={(v) => setForm({ ...form, ar: v })} />
          <Button type="submit" kind="line" disabled={!free}>
            Add
          </Button>
        </form>
      )}
    </Group>
  );
}
