import Icon from "../../../ui/Icon";
import { lastSeen } from "../lib/helpers";

// One account in a list: its initial, email, an optional badge, when it last signed in, and actions.
// self: the signed-in admin (no actions, so nobody locks themselves out).
export default function AccountRow({ account, badge, self, canManage, onRole, onPassword, onRemove }) {
  return (
    <div className={self ? "acct self" : "acct"}>
      <span className="acct-avatar" aria-hidden="true">
        {(account.email || "?").charAt(0).toUpperCase()}
      </span>
      <div className="acct-main">
        <p className="acct-email">
          <span className="acct-addr" title={account.email}>
            {account.email}
          </span>
          {self && <span className="acct-you">YOU</span>}
        </p>
        <p className="acct-meta">
          {badge}
          <span>{lastSeen(account.last_sign_in_at)}</span>
        </p>
      </div>
      {!self && (
        <div className="acct-actions">
          {onRole && (
            <button type="button" className="icon-btn" title="Change role" aria-label={`Change role of ${account.email}`} onClick={onRole}>
              <Icon name="shield" size={16} />
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            title={canManage ? "Set a new password" : "Needs the server function (see the note above)"}
            aria-label={`Set a new password for ${account.email}`}
            disabled={!canManage}
            onClick={onPassword}
          >
            <Icon name="key" size={16} />
          </button>
          <button
            type="button"
            className="icon-btn danger"
            title={canManage ? "Remove this account" : "Needs the server function (see the note above)"}
            aria-label={`Remove ${account.email}`}
            disabled={!canManage}
            onClick={onRemove}
          >
            <Icon name="trash" size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
