import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import { getFloor, saveFloor } from "../../../../core/floors";
import { DASHBOARD as ERRORS, saveErrorText } from "../../../../errors";
import FloorEditor from "../../../../floor/editor/FloorEditor";
import { newFloor, readFloor } from "../../../../floor/floor";
import Modal from "../../../shell/Modal";
import { keepFloor } from "./useLiveTables";

const KIT = { btn: "tbtn", box: "panel", whose: "Your" };

// EDIT TABLES: the drawing board (src/floor/editor/) in the shop's dashboard, for the owner and a branch's manager.
//   start, slot, guard, notify: see TablesTab.jsx
export default function EditTables({ branch, start, theme, slot, guard, notify, onClose }) {
  const [conflict, setConflict] = useState(null); // { mine, theirs }: somebody else saved this floor meanwhile
  const closeConflict = useCallback(() => setConflict(null), []);
  // the dashboard asks before it leaves
  const onDirty = useCallback((dirty) => void (guard.current = dirty ? () => !window.confirm("Your tables aren't saved. Leave without saving?") : null), [guard]);

  async function onSave(value, seen) {
    const { data, error } = await saveFloor(branch.id, value, seen);
    if (error) {
      console.error("Rately: couldn't save the tables", error);
      notify(error.code ? saveErrorText(error, "the tables") : ERRORS.floorNotSaved, "error");
      return null;
    }
    if (data.conflict) {
      const theirs = await getFloor(branch.id);
      if (!theirs.error) return { conflict: { floor: readFloor(theirs.data.floor) || newFloor(), at: theirs.data.at } };
      notify(ERRORS.floorNotSaved, "error");
      return null;
    }
    keepFloor(branch.id, value, data.at);
    notify("Saved. The team sees it now");
    return data;
  }
  const onConflict = ({ mine, theirs }, saved) =>
    setConflict({
      mine,
      theirs: () => {
        keepFloor(branch.id, saved.floor, saved.at);
        theirs();
      },
    });
  const answer = (whose) => () => {
    setConflict(null);
    conflict[whose]();
  };

  const acts = ({ dirty, saving, save, discard }) =>
    slot &&
    createPortal(
      <>
        {dirty && <span className="muted tbl-unsaved">Not saved yet</span>}
        {dirty ? (
          <button type="button" className="tbtn" disabled={saving} onClick={discard}>DISCARD</button>
        ) : (
          <button type="button" className="tbtn" onClick={onClose}>BACK TO LIVE</button>
        )}
        <button type="button" className="tbtn primary with-icon" disabled={!dirty || saving} onClick={save}>
          {saving && <span className="spin" aria-hidden="true" />}
          SAVE CHANGES
        </button>
      </>,
      slot
    );
  return (
    <>
      <FloorEditor start={start} side={theme} kit={KIT} acts={acts} onSave={onSave} onConflict={onConflict} onDirty={onDirty} onFull={() => notify(ERRORS.floorFull, "error")} />
      {conflict && (
        <Modal title="Somebody else changed these tables" onClose={closeConflict}>
          <p className="muted">They saved while you were drawing. Which floor stays?</p>
          <div className="tools tbl-modal-acts">
            <button type="button" className="tbtn" onClick={answer("theirs")}>KEEP THEIRS</button>
            <button type="button" className="tbtn primary" onClick={answer("mine")}>KEEP MINE</button>
          </div>
        </Modal>
      )}
    </>
  );
}
