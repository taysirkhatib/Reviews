import { useState } from "react";
import Icon from "../../../ui/Icon";
import { BRAND } from "../../../core/brand";
import { ORDER_TYPES } from "@shop/orderTypes";
import { formatDate } from "../../../core/format";
import AccountRow from "./AccountRow";
import CopyButton from "./CopyButton";
import QrCode from "./QrCode";
import { downloadQrCard } from "../lib/qr";
import { reviewLink, shortLink } from "../lib/helpers";

// DOWNLOAD QR → a print-ready PNG card (company, QR code, branch name, order type, "scan to rate").
// type: one of tenants/<shop>/orderTypes.js, or none for the link without a type.
export function DownloadQrButton({ branch, type = null, className = "tbtn with-icon" }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const info = ORDER_TYPES.find((t) => t.key === type);
        await downloadQrCard({
          link: reviewLink(branch, type),
          branchName: branch.name,
          kind: info?.print || "",
          fileName: `${BRAND.id}-${branch.code}${type ? `-${type}` : ""}-qr.png`,
        });
        setBusy(false);
      }}
    >
      {busy ? <span className="spin" aria-hidden="true" /> : <Icon name="download" size={15} />}
      {busy ? "PREPARING…" : "DOWNLOAD QR"}
    </button>
  );
}

// A BRANCH'S RATING QR CODES: one per order type (tenants/<shop>/orderTypes.js: in-house, takeaway / delivery), each
// with its link, COPY LINK and DOWNLOAD QR. The pages look the same; the dashboard shows which one a review
// came from. primary: DOWNLOAD QR as the main button (the "branch is ready" screen).
export function BranchQrs({ branch, primary = false }) {
  return (
    <div className="branch-qrs">
      {ORDER_TYPES.map((type) => {
        const link = reviewLink(branch, type.key);
        return (
          <div className="branch-body" key={type.key}>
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
                <DownloadQrButton branch={branch} type={type.key} className={primary ? "tbtn with-icon primary" : undefined} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ONE BRANCH: status, its rating QR codes and links (one per order type), its logins, and rename / close /
// delete (not the main branch). readOnly: the QR codes and links only.
export default function BranchCard({ branch, readOnly, logins, canManage, onAddLogin, onPassword, onRemove, onRename, onToggle, onDelete }) {
  const status = branch.active ? "open" : "closed";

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

      <BranchQrs branch={branch} />
      <p className="set-hint branch-qrs-note">
        Customers see the same page from both. QR codes printed before still work; their reviews show no order type.
        {!branch.active && " Closed: these links show customers that the branch isn't taking ratings."}
      </p>

      {!readOnly && <div className="branch-logins">
        <div className="sub-head">
          <span className="set-label">
            Logins <b>{logins.length}</b>
          </span>
          <button type="button" className="lnk-btn" onClick={onAddLogin} disabled={!canManage} title={canManage ? undefined : "Needs the server function (see the note above)"}>
            <Icon name="plus" size={14} />
            ADD LOGIN
          </button>
        </div>
        {logins.length === 0 ? (
          <p className="set-empty">No login yet. Add one so this branch can see its own dashboard.</p>
        ) : (
          logins.map((account) => (
            <AccountRow
              key={account.id}
              account={account}
              canManage={canManage}
              onPassword={() => onPassword(account)}
              onRemove={() => onRemove(account)}
            />
          ))
        )}
      </div>}

      {!readOnly && <footer className="branch-foot">
        <button type="button" className="lnk-btn" onClick={onRename}>
          <Icon name="edit" size={14} />
          RENAME
        </button>
        {!branch.is_default && (
          <button type="button" className={branch.active ? "lnk-btn danger" : "lnk-btn"} onClick={onToggle}>
            <Icon name="power" size={14} />
            {branch.active ? "CLOSE BRANCH" : "REOPEN BRANCH"}
          </button>
        )}
        {!branch.is_default && (
          <button type="button" className="lnk-btn danger" onClick={onDelete}>
            <Icon name="trash" size={14} />
            DELETE BRANCH
          </button>
        )}
      </footer>}
    </article>
  );
}
