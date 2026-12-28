import { useState } from "react";
import { DASHBOARD as ERRORS } from "../../../../errors";
import { titleOf } from "../../../../floor/floor";
import { saveTableCodes } from "../../../../floor/tableCodes";
import Icon from "../../../../ui/Icon";
import Modal from "../../../shell/Modal";
import QrCode from "../../../shell/QrCode";
import { tableLink } from "../../../shell/links";

// QR CODES on the Tables tab: the code of every table, to download one by one or all together (src/floor/tableCodes.js).
export default function QrCards({ tables, branch, notify, onClose }) {
  const [busy, setBusy] = useState(false);
  const linkOf = (table) => tableLink(branch, table.code);

  async function download(some) {
    setBusy(true);
    try {
      await saveTableCodes(some, linkOf, `QR codes ${branch.code}.zip`);
    } catch (error) {
      console.error("Rately: couldn't draw the QR codes", error);
      notify(ERRORS.cardsFailed, "error");
    }
    setBusy(false);
  }

  return (
    <Modal title="QR codes" onClose={onClose} wide>
      <div className="tbl-sheet">
        {tables.map((table) => (
          <figure key={table.id}>
            <QrCode text={linkOf(table)} label={`QR code of ${titleOf(table)}`} />
            <figcaption>
              <b dir="auto">{titleOf(table)}</b>
              <button type="button" className="tbl-round small" aria-label={`Download ${titleOf(table)}`} title="Download" disabled={busy} onClick={() => download([table])}>
                <Icon name="download" size={14} />
              </button>
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="tools tbl-modal-acts">
        <button type="button" className="tbtn primary with-icon" disabled={busy} onClick={() => download(tables)}>
          {busy ? <span className="spin" aria-hidden="true" /> : <Icon name="download" size={14} />}
          DOWNLOAD ALL
        </button>
      </div>
    </Modal>
  );
}
