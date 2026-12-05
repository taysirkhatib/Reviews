import { useCallback, useState } from "react";
import Icon from "../../../ui/Icon";
import { NewAccountModal, PasswordModal, RemoveModal } from "../components/AccountDialogs";
import BranchCard from "../components/BranchCard";
import { NewBranchWizard, RenameModal, ToggleBranchModal } from "../components/BranchDialogs";
import Notice from "../components/Notice";
import SectionHead from "../components/SectionHead";
import { DatabaseSetup, FunctionSetup } from "../components/SetupNotices";
import { isTestAddress } from "../lib/helpers";

// BRANCHES: every branch as a card (QR code, link, logins, rename / close) and NEW BRANCH.
export default function BranchesSection({ branchState, accounts, fn, notify, onAccountsChanged }) {
  const { branches, loading, error, missing, upsert } = branchState;
  const [dialog, setDialog] = useState(null); // { type, branch?, account? }
  const close = useCallback(() => setDialog(null), []);
  const canManage = fn.state === "ready";

  const accountsChanged = useCallback(
    (message) => {
      notify(message);
      onAccountsChanged();
    },
    [notify, onAccountsChanged]
  );
  const branchSaved = useCallback(
    (branch, message) => {
      upsert(branch);
      notify(message);
    },
    [upsert, notify]
  );

  if (missing) return <DatabaseSetup />;
  if (loading) return <div className="panel set-card sk-card" aria-label="Loading" />;
  if (error) return <p className="set-result error">Couldn&apos;t load the branches: {error}</p>;

  const loginsOf = (id) => accounts.list.filter((a) => a.role === "branch" && a.branch_id === id);
  const open = branches.filter((b) => b.active).length;
  const logins = accounts.list.filter((a) => a.role === "branch").length;

  return (
    <>
      <SectionHead
        icon="store"
        title="Branches"
        text="Each branch has its own review link and QR code, and its own logins that see only its dashboard."
        action={
          <button type="button" className="tbtn with-icon primary" onClick={() => setDialog({ type: "new" })}>
            <Icon name="plus" size={15} />
            NEW BRANCH
          </button>
        }
      />

      <div className="set-stats">
        <span>
          <b>{branches.length}</b> {branches.length === 1 ? "branch" : "branches"}
        </span>
        <span>
          <b>{open}</b> taking ratings
        </span>
        <span>
          <b>{logins}</b> branch {logins === 1 ? "login" : "logins"}
        </span>
      </div>

      {isTestAddress() && (
        <Notice tone="warn" title="You're on a test address">
          Links and QR codes made here point to <b>{window.location.host}</b>, which customers&apos; phones can&apos;t
          open. Print them from Settings on the live site.
        </Notice>
      )}
      {fn.state === "setup" && <FunctionSetup fn={fn} />}
      {accounts.missing && <DatabaseSetup />}

      <div className="branch-list">
        {branches.map((branch) => (
          <BranchCard
            key={branch.id}
            branch={branch}
            logins={loginsOf(branch.id)}
            canManage={canManage}
            onAddLogin={() => setDialog({ type: "login", branch })}
            onPassword={(account) => setDialog({ type: "password", account, branch })}
            onRemove={(account) => setDialog({ type: "remove", account })}
            onRename={() => setDialog({ type: "rename", branch })}
            onToggle={() => setDialog({ type: "toggle", branch })}
          />
        ))}
      </div>

      {dialog?.type === "new" && (
        <NewBranchWizard
          branches={branches}
          canCreateLogins={canManage}
          onClose={close}
          onBranchAdded={(branch) => branchSaved(branch, `${branch.name} added`)}
          onLoginAdded={onAccountsChanged}
        />
      )}
      {dialog?.type === "login" && (
        <NewAccountModal branches={branches} fixedBranch={dialog.branch} onClose={close} onDone={accountsChanged} />
      )}
      {dialog?.type === "password" && (
        <PasswordModal account={dialog.account} branchName={dialog.branch.name} onClose={close} onDone={accountsChanged} />
      )}
      {dialog?.type === "remove" && <RemoveModal account={dialog.account} onClose={close} onDone={accountsChanged} />}
      {dialog?.type === "rename" && <RenameModal branch={dialog.branch} onClose={close} onSaved={branchSaved} />}
      {dialog?.type === "toggle" && <ToggleBranchModal branch={dialog.branch} onClose={close} onSaved={branchSaved} />}
    </>
  );
}
