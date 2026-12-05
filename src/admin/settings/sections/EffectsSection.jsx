import { useState } from "react";
import Icon from "../../../ui/Icon";
import { BRAND } from "../../../config/brand";
import { EFFECT_THEMES } from "../../../config/settings";
import { STRENGTHS } from "../../../core/effect";
import { QUESTIONS } from "../../../core/questions";
import { isMissingSetup } from "../../../core/branches";
import FallingLayer from "../../../effects/FallingLayer";
import { THEMES, itemCount } from "../../../effects/themes";
import SectionHead from "../components/SectionHead";
import { DatabaseSetup } from "../components/SetupNotices";

const STRENGTH_LABELS = { subtle: "Subtle", normal: "Normal", lively: "Lively" };

function saveErrorMessage(error) {
  if (isMissingSetup(error)) return "The database needs its one-time update first (see above).";
  if (error?.code === "42501" || /row-level security/i.test(error?.message || "")) {
    return "Only admins can change the effect. Sign out and in again if you were just made admin.";
  }
  return error?.message || "Couldn't save. Please try again.";
}

// One theme to choose: its pictures on a dark strip (the rating page is dark), its name and a line about it.
function ThemeCard({ id, active, onPick }) {
  const theme = THEMES[id];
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

// A small rating page with the chosen effect falling over it.
function Preview({ theme, strength }) {
  return (
    <aside className="q-preview" aria-label="Preview of the rating page">
      <p className="set-label">What customers see</p>
      <div className="fx-phone">
        <div className="fx-phone-card" aria-hidden="true">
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
        {theme !== "off" && <FallingLayer contained theme={theme} strength={strength} />}
      </div>
      <p className="set-hint">
        {theme === "off"
          ? "Every branch's rating page shows the same effect."
          : "Every branch's rating page shows this. It stops on the thank-you screen and never covers a tap."}
      </p>
    </aside>
  );
}

// FALLING EFFECT: pictures that fall gently over the rating page (src/effects). One choice for the whole
// company (every branch), shown to customers straight away. The themes offered come from EFFECT_THEMES in
// src/config/settings.js.
export default function EffectsSection({ effect, notify }) {
  const { loading, error, missing, draft, dirty, setDraft, discard, save } = effect;
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  if (loading) return <div className="panel set-card sk-card" aria-label="Loading" />;
  if (error) return <p className="set-result error">Couldn&apos;t load the effect: {error}</p>;

  const choices = ["off", ...EFFECT_THEMES.filter((id) => THEMES[id])];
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
    notify(draft.theme === "off" ? "Falling effect turned off." : `${THEMES[draft.theme].name} is falling on the rating page now.`);
  }

  return (
    <>
      <SectionHead
        icon="sparkle"
        title="Falling effect"
        text="Pictures that fall gently over the rating page on every branch, for the season or the brand. They never cover a tap, and they stop on the thank-you screen."
      />

      {missing && <DatabaseSetup />}

      <div className="q-layout">
        <div className="fx-choices">
          <div className="fx-themes" role="radiogroup" aria-label="Theme">
            {choices.map((id) => (
              <ThemeCard key={id} id={id} active={draft.theme === id} onPick={() => pick({ theme: id })} />
            ))}
          </div>

          {draft.theme !== "off" && (
            <div className="fx-strength">
              <p className="set-label" id="fx-strength-label">
                How many
              </p>
              <div className="chips" role="radiogroup" aria-labelledby="fx-strength-label">
                {STRENGTHS.map((strength) => (
                  <button
                    type="button"
                    key={strength}
                    role="radio"
                    aria-checked={draft.strength === strength}
                    className={draft.strength === strength ? "chip active" : "chip"}
                    onClick={() => pick({ strength })}
                  >
                    {STRENGTH_LABELS[strength]}
                  </button>
                ))}
              </div>
              <p className="set-hint">
                About {itemCount(draft.theme, draft.strength, 390)} on a phone screen and{" "}
                {itemCount(draft.theme, draft.strength, 1400)} on a computer at a time.
              </p>
            </div>
          )}
        </div>
        <Preview theme={draft.theme} strength={draft.strength} />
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
