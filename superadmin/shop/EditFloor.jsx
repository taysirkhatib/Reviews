import { useCallback, useMemo } from "react";
import FloorEditor from "../../src/floor/editor/FloorEditor";
import { newFloor, readFloor } from "../../src/floor/floor";
import { call } from "../lib/api";
import { change } from "../lib/ask";
import { ERRORS } from "../lib/errors";
import { guard } from "../lib/route";
import { tableLinkOf } from "../lib/shops";
import { openTableCodes } from "../popups/TableCodes";
import { Button } from "../ui/Parts";
import { confirm, openPopup, Popup, useClose } from "../ui/Popup";
import Qr, { copy } from "../ui/Qr";
import { toast } from "../ui/Toast";
import { PartHead } from "./parts";

// TABLES > EDIT: a branch's floor on the drawing board of the shop's own dashboard (src/floor/editor/). The owner and the
// branch's manager can change it there later; when both save, it asks whose floor stays.

// the saved floor of a branch: { data: { floor, at }, error }
export async function loadFloor(branch) {
  const { data, error } = await call("superadmin_floor", { branch: branch.id });
  return error ? { data: null, error } : { data: { floor: readFloor(data.floor) || newFloor(), at: data.at }, error: null };
}

const leaving = (leave) => confirm({ title: "Leave without saving?", text: "The tables aren't saved.", yes: "Leave", no: "Stay", red: true, work: leave });
const onDirty = (dirty) => {
  if (dirty) guard.ask = leaving;
  else if (guard.ask === leaving) guard.ask = null;
};
const onFull = () => toast(ERRORS.floorFull);
const onConflict = (answers) => openPopup(<Conflict {...answers} />);

export default function EditFloor({ shop, branch, start, night, onClose }) {
  const kit = useMemo(
    () => ({
      btn: "btn line small",
      box: "card",
      whose: "The",
      QrCode: Qr,
      linkOf: (code) => tableLinkOf(shop, branch, code),
      copyButton: (link) => (
        <Button kind="line small" onClick={() => copy(link)}>
          Copy link
        </Button>
      ),
    }),
    [shop, branch]
  );
  const onCards = useCallback((tables) => openTableCodes(shop, branch, tables), [shop, branch]);

  async function onSave(floor, seen) {
    const { data, error } = await change("superadmin_save_floor", { branch: branch.id, floor, seen });
    const theirs = data?.conflict && (await loadFloor(branch));
    const wrong = error || theirs?.error;
    if (wrong) toast(wrong);
    else if (!theirs) toast("Saved");
    return wrong ? null : theirs ? { conflict: theirs.data } : data;
  }

  const acts = ({ dirty, saving, save, discard }) => (
    <PartHead shop={shop} section="tables">
      <small>{dirty ? "Not saved yet" : branch.name}</small>
      <Button kind="line" disabled={saving} onClick={dirty ? discard : onClose}>
        {dirty ? "Discard" : "Done"}
      </Button>
      <Button disabled={!dirty || saving} onClick={save}>
        Save changes
      </Button>
    </PartHead>
  );
  return (
    <div className="tbl-moods board" data-side={night ? "dark" : "light"}>
      <FloorEditor start={start} side={night ? "dark" : "light"} kit={kit} acts={acts} onSave={onSave} onConflict={onConflict} onDirty={onDirty} onCards={onCards} onFull={onFull} />
    </div>
  );
}

function Conflict({ mine, theirs }) {
  const close = useClose();
  const pick = (work) => () => {
    close();
    work();
  };
  return (
    <Popup
      title="Somebody else changed these tables"
      yes="Save mine"
      onSubmit={pick(mine)}
      buttons={
        <Button kind="line" onClick={pick(theirs)}>
          Keep theirs
        </Button>
      }
    >
      <p>They saved while you were drawing. Saving yours replaces it.</p>
    </Popup>
  );
}
