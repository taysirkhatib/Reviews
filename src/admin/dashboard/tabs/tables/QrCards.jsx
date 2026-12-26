import { useState } from "react";
import { BRAND } from "../../../../core/brand";
import { saveFile } from "../../../../core/files";
import { langOf, nameProps } from "../../../../core/look";
import { publicUrl } from "../../../../core/publicUrl";
import { zip } from "../../../../core/zip";
import { DASHBOARD as ERRORS } from "../../../../errors";
import { titleOf } from "../../../../floor/floor";
import Icon from "../../../../ui/Icon";
import Modal from "../../../shell/Modal";
import QrCode from "../../../shell/QrCode";
import { tableLink } from "../../../shell/links";
import { drawQrCard } from "../../../shell/qr";

const fileOf = (table) => `${titleOf(table).replace(/[\\/:*?"<>|]/g, "-")} (${table.code}).png`;

// THE QR CARDS of one table or of all of them, as they are printed: one picture, or a ZIP file with a picture for each.
export default function QrCards({ tables, branch, notify, onClose }) {
  const [busy, setBusy] = useState(false);
  const many = tables.length > 1;

  async function download() {
    setBusy(true);
    try {
      const files = [];
      for (const table of tables) {
        const card = await drawQrCard({ link: tableLink(branch, table.code), branchName: titleOf(table), kind: branch.name.toUpperCase() });
        files.push([fileOf(table), many ? new Uint8Array(await card.arrayBuffer()) : card]);
      }
      if (many) saveFile(`QR codes ${branch.code}.zip`, zip(files));
      else saveFile(...files[0]);
    } catch (error) {
      console.error("Rately: couldn't draw the QR cards", error);
      notify(ERRORS.cardsFailed, "error");
    }
    setBusy(false);
  }

  return (
    <Modal title={many ? "QR codes" : titleOf(tables[0])} onClose={onClose} wide={many}>
      <div className={many ? "tbl-sheet" : "tbl-sheet one"}>
        {tables.map((table) => (
          <figure key={table.id}>
            {BRAND.logo ? <img src={publicUrl(BRAND.logo)} alt={BRAND.name} /> : <b {...nameProps(BRAND.name)}>{BRAND.name}</b>}
            {BRAND.subtitle && <small lang={langOf(BRAND.subtitle)}>{BRAND.subtitle}</small>}
            <QrCode text={tableLink(branch, table.code)} label={`QR code of ${titleOf(table)}`} />
            <strong dir="auto">{titleOf(table)}</strong>
            <em dir="auto">{branch.name}</em>
            <span>SCAN TO RATE YOUR VISIT</span>
          </figure>
        ))}
      </div>
      <div className="tools tbl-modal-acts">
        <button type="button" className="tbtn primary with-icon" disabled={busy} onClick={download}>
          {busy ? <span className="spin" aria-hidden="true" /> : <Icon name="download" size={14} />}
          {many ? "DOWNLOAD ALL" : "DOWNLOAD QR"}
        </button>
      </div>
    </Modal>
  );
}
