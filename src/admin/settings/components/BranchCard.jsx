import { useState } from "react";
import Icon from "../../../ui/Icon";
import { BRAND } from "../../../core/brand";
import { ORDER_TYPES } from "../../../core/orderTypes";
import { formatDate } from "../../../core/format";
import CopyButton from "../../shell/CopyButton";
import QrCode from "../../shell/QrCode";
import { downloadQrCard } from "../../shell/qr";
import { reviewLink, shortLink } from "../../shell/links";

// a shop that doesn't tell order types apart has one code a branch, and its link names no type (super admin makes the same)
const EVERY_VISIT = { key: null, label: "Every visit", print: "" };

// DOWNLOAD QR → a print-ready PNG card (company, QR code, branch name, order type, "scan to rate").
function DownloadQrButton({ branch, type }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="tbtn with-icon"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await downloadQrCard({
          link: reviewLink(branch, type.key),
          branchName: branch.name,
          kind: type.print,
          fileName: `${BRAND.id}-${branch.code}${type.key ? `-${type.key}` : ""}-qr.png`,
        });
        setBusy(false);
      }}
    >
      {busy ? <span className="spin" aria-hidden="true" /> : <Icon name="download" size={15} />}
      {busy ? "PREPARING…" : "DOWNLOAD QR"}
    </button>
  );
}

// ONE BRANCH: whether it takes ratings, and its QR codes, one per order type (core/orderTypes.js), each with its link,
// COPY LINK and DOWNLOAD QR. The pages look the same; the dashboard shows which one a review came from.
export default function BranchCard({ branch }) {
  const status = branch.active ? "open" : "closed";
  const types = ORDER_TYPES.length > 1 ? ORDER_TYPES : [EVERY_VISIT];
  const note = [
    types.length > 1 && `Customers see the same page from both. QR codes printed before still work; their reviews count as ${types[0].label}.`,
    !branch.active && "Closed: these links show customers that the branch isn't taking ratings.",
  ].filter(Boolean);

  return (
    <article className={`panel set-card branch-card ${status}`} aria-label={branch.name}>
      <header className="branch-head">
        <span className="set-icon" aria-hidden="true">
          <Icon name="store" size={18} />
        </span>
        <div className="branch-title">
          <h3>{branch.name}</h3>
          <p>
            <span className={`pill ${status}`}>
              <i aria-hidden="true" />
              {branch.active ? "Taking ratings" : "Closed"}
            </span>
            {branch.is_default && <span className="pill main">Main branch</span>}
            <span className="branch-since">Added {formatDate(branch.created_at).split(",")[0]}</span>
          </p>
        </div>
      </header>

      <div className="branch-qrs">
        {types.map((type) => {
          const link = reviewLink(branch, type.key);
          return (
            <div className="branch-body" key={type.label}>
              <div className="qr-box">
                <QrCode text={link} label={`${type.label} QR code for ${branch.name}`} />
              </div>
              <div className="branch-link">
                <span className="set-label">{type.label}</span>
                <a className="link-chip" href={link} target="_blank" rel="noopener noreferrer" title="Open the rating page">
                  <Icon name="link" size={15} />
                  <span>{shortLink(link)}</span>
                  <Icon name="external" size={13} />
                </a>
                <div className="set-actions">
                  <CopyButton text={link} label="COPY LINK" />
                  <DownloadQrButton branch={branch} type={type} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {note.length > 0 && <p className="set-hint branch-qrs-note">{note.join(" ")}</p>}
    </article>
  );
}
