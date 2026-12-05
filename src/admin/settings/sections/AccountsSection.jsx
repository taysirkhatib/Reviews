import { useCallback, useState } from "react";
import Icon from "../../../ui/Icon";
import AccountRow from "../components/AccountRow";
import { NewAccountModal, PasswordModal, RemoveModal, RoleModal } from "../components/AccountDialogs";
import SectionHead from "../components/SectionHead";
import { DatabaseSetup, FunctionSetup } from "../components/SetupNotices";
import { ROLE_NAMES } from "../lib/helpers";

// ACCOUNTS: everyone who can sign in, grouped: company (admins, owners), branch logins, and accounts
// without a role (they can't sign in). Change roles, set passwords, remove, or add an account.
export default function AccountsSection({ accounts, branches, fn, selfEmail, notify, onAccountsChanged }) {
  const [dialog, setDialog] = useState(null); // { type, account? }
  const close = useCallback(() => setDialog(null), []);
  const canManage = fn.state === "ready";
  const done = useCallback(
    (message) => {
      notify(message);
      onAccountsChanged();
    },
    [notify, onAccountsChanged]
  );

  if (accounts.missing) return <DatabaseSetup />;
  if (accounts.loading) return <div className="panel set-card sk-card" aria-label="Loading" />;
  if (accounts.error) return <p className="set-result error">Couldn&apos;t load the accounts: {accounts.error}</p>;

  const branchName = (id) => branches.find((b) => b.id === id)?.name || "Unknown branch";
  const list = accounts.list;
  const groups = [
    {
      title: "COMPANY",
      hint: "Admins and owners see every branch.",
      rows: list.filter((a) => a.role === "admin" || a.role === "owner").sort((a, b) => a.role.localeCompare(b.role)),
    },
    {
      title: "BRANCH LOGINS",
      hint: "Each sees only its own branch.",
      rows: list.filter((a) => a.role === "branch").sort((a, b) => branchName(a.branch_id).localeCompare(branchName(b.branch_id))),
    },
    {
      title: "NO ACCESS",
      hint: "These accounts can't sign in. Give them a role, or remove them.",
      rows: list.filter((a) => !["admin", "owner", "branch"].includes(a.role)),
    },
  ].filter((group) => group.rows.length);

  const badge = (account) =>
    account.role === "branch" ? (
      <span className="role-tag branch">
        <Icon name="pin" size={11} />
        {branchName(account.branch_id)}
      </span>
    ) : (
      <span className={`role-tag ${account.role || "none"}`}>{ROLE_NAMES[account.role] || ROLE_NAMES[""]}</span>
    );

  return (
    <div className="set-narrow">
      <SectionHead
        icon="users"
        title="Accounts"
        text="Everyone who can sign in to the owner pages, and what they see."
        action={
          <button
            type="button"
            className="tbtn with-icon primary"
            disabled={!canManage}
            title={canManage ? undefined : "Needs the server function (see the note below)"}
            onClick={() => setDialog({ type: "new" })}
          >
            <Icon name="userPlus" size={15} />
            NEW ACCOUNT
          </button>
        }
      />
      {fn.state === "setup" && <FunctionSetup fn={fn} />}

      {groups.map((group) => (
        <section className="panel set-card acct-group" key={group.title} aria-label={group.title}>
          <div className="sub-head">
            <span className="set-label">
              {group.title} <b>{group.rows.length}</b>
            </span>
            <span className="set-hint">{group.hint}</span>
          </div>
          {group.rows.map((account) => (
            <AccountRow
              key={account.id}
              account={account}
              badge={badge(account)}
              self={account.email === selfEmail}
              canManage={canManage}
              onRole={() => setDialog({ type: "role", account })}
              onPassword={() => setDialog({ type: "password", account })}
              onRemove={() => setDialog({ type: "remove", account })}
            />
          ))}
        </section>
      ))}

      {dialog?.type === "new" && <NewAccountModal branches={branches} onClose={close} onDone={done} />}
      {dialog?.type === "role" && <RoleModal account={dialog.account} branches={branches} onClose={close} onDone={done} />}
      {dialog?.type === "password" && (
        <PasswordModal
          account={dialog.account}
          branchName={dialog.account.role === "branch" ? branchName(dialog.account.branch_id) : null}
          onClose={close}
          onDone={done}
        />
      )}
      {dialog?.type === "remove" && <RemoveModal account={dialog.account} onClose={close} onDone={done} />}
    </div>
  );
}
