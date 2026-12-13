import { useState } from "react";
import Icon from "../../../ui/Icon";
import { BRAND } from "../../../config/brand";
import { EFFECT_THEMES } from "../../../config/settings";
import { LINE_DESIGNS, LINE_STRENGTHS, STRENGTHS } from "../../../core/effect";
import { QUESTIONS } from "../../../core/questions";
import { isMissingSetup } from "../../../core/branches";
import FallingLayer from "../../../effects/FallingLayer";
import LineArt from "../../../effects/LineArt";
import { LINE_ART } from "../../../effects/lines";
import { THEMES, itemCount, withPicked } from "../../../effects/themes";
import SectionHead from "../components/SectionHead";
import { DatabaseSetup } from "../components/SetupNotices";

const STRENGTH_LABELS = { subtle: "Subtle", normal: "Normal", lively: "Lively" };
const percent = (value) => `${Math.round(value * 100)}%`;

function saveErrorMessage(error) {
  if (isMissingSetup(error)) return "The database needs its one-time update first (see above).";
  if (error?.code === "42501" || /row-level security/i.test(error?.message || "")) {
    return "Only admins can change the effects. Sign out and in again if you were just made admin.";
  }
  return error?.message || "Couldn't save. Please try again.";
}

// What the toast says after saving.
function savedMessage({ theme, lines }) {
  const parts = [];
  if (lines !== "off") parts.push(`${LINE_ART[lines].name} lines`);
  if (theme !== "off") parts.push(`${THEMES[theme].name} falling`);
  return parts.length ? `The rating page now shows ${parts.join(" and ")}.` : "Lines and falling effect turned off.";
}

// One line design to choose: a small rating card with the lines on it, and its name.
function LineCard({ id, active, onPick }) {
  const art = LINE_ART[id];
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      className={active ? "fx-theme fx-line active" : "fx-theme fx-line"}
      onClick={onPick}
      title={art ? art.text : "No lines on the rating card."}
    >
      <span className="fx-line-pic" aria-hidden="true">
        <span className={art ? "fx-line-card lined" : "fx-line-card"}>
          {art ? <LineArt design={id} strength={0.9} size={[358, 768]} /> : <i>NONE</i>}
        </span>
      </span>
      <b>{art ? art.name : "None"}</b>
    </button>
  );
}

// One falling theme to choose: its pictures on a dark strip (the rating page is dark), its name and a line about it.
// A theme whose pictures can be picked shows only the ones left on.
function ThemeCard({ id, active, picked, onPick }) {
  const theme = withPicked(THEMES[id], picked);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      className={active ? "fx-theme active" : "fx-theme"}
      onClick={onPick}
    >
      <span className="fx-theme-icons" aria-hidden="true">
        {theme ? theme.icons.map((icon) => <img key={icon.label} src={icon.src} alt="" />) : <i>OFF</i>}
      </span>
      <b>{theme ? theme.name : "Off"}</b>
      <span>{theme ? theme.text : "Nothing falls on the rating page."}</span>
    </button>
  );
}

// Which of the theme's pictures fall: only for a theme with `pick: true` (the brand's, src/effects/themes.js).
// Each picture switches on and off; at least one stays on. All on is saved as null, so a picture added to the
// theme later falls too.
function IconPicks({ id, picked, onChange }) {
  const theme = THEMES[id];
  const on = withPicked(theme, picked).icons.map((icon) => icon.id);
  const flip = (iconId) => {
    const next = theme.icons.map((icon) => icon.id).filter((x) => (x === iconId ? !on.includes(x) : on.includes(x)));
    if (!next.length) return;
    onChange(next.length === theme.icons.length ? null : next);
  };
  return (
    <div className="fx-strength">
      <p className="set-label" id="fx-icons-label">
        Pictures that fall
      </p>
      <div className="fx-picks" role="group" aria-labelledby="fx-icons-label">
        {theme.icons.map((icon) => {
          const active = on.includes(icon.id);
          const last = active && on.length === 1;
          return (
            <button
              type="button"
              key={icon.id}
              aria-pressed={active}
              disabled={last}
              title={last ? "At least one picture stays on." : undefined}
              className={active ? "fx-pick active" : "fx-pick"}
              onClick={() => flip(icon.id)}
            >
              <span className="fx-pick-pic" aria-hidden="true">
                <img src={icon.src} alt="" />
              </span>
              <span className="fx-pick-name">{icon.label}</span>
              {active && <Icon name="check" size={14} />}
            </button>
          );
        })}
      </div>
      <p className="set-hint">
        {on.length} of {theme.icons.length} on. Only the {theme.name} theme lets you choose its pictures; at least
        one stays on.
      </p>
    </div>
  );
}

// A small row of choices (how many, line strength).
function Chips({ id, label, options, value, text, onPick }) {
  return (
    <div className="fx-strength">
      <p className="set-label" id={id}>
        {label}
      </p>
      <div className="chips" role="radiogroup" aria-labelledby={id}>
        {options.map((option) => (
          <button
            type="button"
            key={option}
            role="radio"
            aria-checked={value === option}
            className={value === option ? "chip active" : "chip"}
            onClick={() => onPick(option)}
          >
            {text(option)}
          </button>
        ))}
      </div>
    </div>
  );
}

// A small rating page with the chosen lines on its card and the chosen effect falling over it.
function Preview({ draft }) {
  const { theme, strength, lines, lineStrength, icons } = draft;
  return (
    <aside className="q-preview" aria-label="Preview of the rating page">
      <p className="set-label">What customers see</p>
      <div className="fx-phone">
        <div className={lines !== "off" ? "fx-phone-card lined" : "fx-phone-card"} aria-hidden="true">
          {lines !== "off" && <LineArt design={lines} strength={lineStrength} />}
          <p className="fx-phone-brand">{BRAND.name}</p>
          <p className="fx-phone-script">Your opinion matters!</p>
          {QUESTIONS.map((q) => (
            <div className="fx-phone-row" key={q.key}>
              <span>{q.label}</span>
              <i>★★★★★</i>
            </div>
          ))}
          <span className="fx-phone-btn">SEND MY RATING</span>
        </div>
        {theme !== "off" && <FallingLayer contained theme={theme} strength={strength} icons={icons} />}
      </div>
      <p className="set-hint">
        Every branch&apos;s rating page shows this. The lines stay on every customer screen; the falling pictures
        stop on the thank-you screen. Neither ever covers a tap.
      </p>
    </aside>
  );
}

// EFFECTS: how the rating page is decorated on every branch (one choice for the whole company, shown to
// customers straight away): fine background lines on the rating card (src/effects/lines.js) and pictures that
// fall over the page (src/effects/themes.js; the themes offered come from EFFECT_THEMES in
// src/config/settings.js).
export default function EffectsSection({ effect, notify }) {
  const { loading, error, missing, draft, dirty, setDraft, discard, save } = effect;
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  if (loading) return <div className="panel set-card sk-card" aria-label="Loading" />;
  if (error) return <p className="set-result error">Couldn&apos;t load the effects: {error}</p>;

  const themes = ["off", ...EFFECT_THEMES.filter((id) => THEMES[id])];
  const designs = ["off", ...LINE_DESIGNS.filter((id) => LINE_ART[id])];
  const pick = (patch) => {
    setSaveError("");
    setDraft(patch);
  };

  async function handleSave() {
    setSaving(true);
    setSaveError("");
    const { error: problem } = await save(draft);
    setSaving(false);
    if (problem) return setSaveError(saveErrorMessage(problem));
    notify(savedMessage(draft));
  }

  return (
    <>
      <SectionHead
        icon="sparkle"
        title="Effects"
        text="Decorate the rating page on every branch: fine lines on the rating card, and pictures that fall for the season or the brand. They never cover a tap."
      />

      {missing && <DatabaseSetup />}

      <div className="q-layout">
        <Preview draft={draft} />
        <div className="fx-choices">
          <section className="fx-group" aria-labelledby="fx-lines-title">
            <h3 className="fx-group-title" id="fx-lines-title">
              Background lines
            </h3>
            <div className="fx-themes fx-lines" role="radiogroup" aria-labelledby="fx-lines-title">
              {designs.map((id) => (
                <LineCard key={id} id={id} active={draft.lines === id} onPick={() => pick({ lines: id })} />
              ))}
            </div>
            {draft.lines !== "off" && (
              <>
                <Chips
                  id="fx-line-strength"
                  label="Line strength"
                  options={LINE_STRENGTHS}
                  value={draft.lineStrength}
                  text={percent}
                  onPick={(lineStrength) => pick({ lineStrength })}
                />
                <p className="set-hint">{LINE_ART[draft.lines].text} Lower strength is more see-through.</p>
              </>
            )}
          </section>

          <section className="fx-group" aria-labelledby="fx-fall-title">
            <h3 className="fx-group-title" id="fx-fall-title">
              Falling pictures
            </h3>
            <div className="fx-themes" role="radiogroup" aria-labelledby="fx-fall-title">
              {themes.map((id) => (
                <ThemeCard
                  key={id}
                  id={id}
                  active={draft.theme === id}
                  picked={draft.icons}
                  onPick={() => pick({ theme: id })}
                />
              ))}
            </div>
            {THEMES[draft.theme]?.pick && (
              <IconPicks id={draft.theme} picked={draft.icons} onChange={(icons) => pick({ icons })} />
            )}
            {draft.theme !== "off" && (
              <>
                <Chips
                  id="fx-strength-label"
                  label="How many"
                  options={STRENGTHS}
                  value={draft.strength}
                  text={(strength) => STRENGTH_LABELS[strength]}
                  onPick={(strength) => pick({ strength })}
                />
                <p className="set-hint">
                  About {itemCount(draft.theme, draft.strength, 390)} on a phone screen and{" "}
                  {itemCount(draft.theme, draft.strength, 1400)} on a computer at a time.
                </p>
              </>
            )}
          </section>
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
