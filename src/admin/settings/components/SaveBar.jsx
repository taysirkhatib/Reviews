import { useState } from "react";
import Icon from "../../../ui/Icon";
import { isMissingSetup } from "../../../core/branches";

function saveErrorMessage(error) {
  if (isMissingSetup(error)) return "The database needs its one-time update first (see above).";
  if (error?.code === "42501" || /row-level security/i.test(error?.message || "")) {
    return "Only admins can change this. Sign out and in again if you were just made admin.";
  }
  return error?.message || "Couldn't save. Please try again.";
}

// The bar at the bottom of a Settings tab while something isn't saved: DISCARD and SAVE CHANGES.
// draft: { draft, dirty, missing, discard, save } from a draft hook; savedText: the toast after saving.
export default function SaveBar({ draft, notify, savedText }) {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  if (!draft.dirty && !saveError) return null;

  async function handleSave() {
    setSaving(true);
    setSaveError("");
    const { error } = await draft.save(draft.draft);
    setSaving(false);
    if (error) return setSaveError(saveErrorMessage(error));
    notify(savedText);
  }

  return (
    <div className="q-savebar" role="region" aria-label="Unsaved changes">
      <span className={saveError ? "q-savebar-text error" : "q-savebar-text"}>
        <Icon name={saveError ? "alert" : "edit"} size={16} />
        {saveError || "You have unsaved changes"}
      </span>
      <div className="q-savebar-actions">
        <button
          type="button"
          className="tbtn"
          disabled={saving || !draft.dirty}
          onClick={() => {
            setSaveError("");
            draft.discard();
          }}
        >
          DISCARD
        </button>
        <button type="button" className="tbtn with-icon primary" disabled={saving || draft.missing || !draft.dirty} onClick={handleSave}>
          <Icon name="check" size={15} />
          {saving ? "SAVING…" : "SAVE CHANGES"}
        </button>
      </div>
    </div>
  );
}
