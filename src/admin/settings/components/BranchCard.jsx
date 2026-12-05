import { useState } from "react";
import Icon from "../../../ui/Icon";
import { BRAND } from "../../../config/brand";
import { formatDate } from "../../../core/format";
import AccountRow from "./AccountRow";
import CopyButton from "./CopyButton";
import QrCode from "./QrCode";
import { downloadQrCard } from "../lib/qr";
import { reviewLink, shortLink } from "../lib/helpers";

// DOWNLOAD QR → a print-ready PNG card (company, QR code, branch name, "scan to rate").
export function DownloadQrButton({ branch, className = "tbtn with-icon" }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await downloadQrCard({
          link: reviewLink(branch),
          branchName: branch.name,
          fileName: `${BRAND.id}-${branch.code}-qr.png`,
        });
        setBusy(false);
      }}
    >
      {busy ? <span className="spin" aria-hidden="true" /> : <Icon name="download" size={15} />}
      {busy ? "PREPARING…" : "DOWNLOAD QR"}
    </button>
  );
}

// ONE BRANCH: status, its QR code and review link, its logins, and rename / close.
export default function BranchCard({ branch, logins, canManage, onAddLogin, onPassword, onRemove, onRename, onToggle }) {
  const link = reviewLink(branch);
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

      <div className="branch-body">
        <div className="qr-box">
          <QrCode text={link} label={`QR code for ${branch.name}`} />
        </div>
        <div className="branch-link">
          <span className="set-label">Review link</span>
          <a className="link-chip" href={link} target="_blank" rel="noopener noreferrer" title="Open the rating page">
            <Icon name="link" size={15} />
            <span>{shortLink(link)}</span>
            <Icon name="external" size={13} />
          </a>
          {branch.is_default && (
            <p className="set-hint">Opens from the plain site address, so QR codes printed before stay valid.</p>
          )}
          {!branch.active && <p className="set-hint">Closed: this link shows customers that the branch isn&apos;t taking ratings.</p>}
          <div className="set-actions">
            <CopyButton text={link} label="COPY LINK" />
            <DownloadQrButton branch={branch} />
          </div>
        </div>
      </div>

      <div className="branch-logins">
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
      </div>

      <footer className="branch-foot">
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
      </footer>
    </article>
  );
}
