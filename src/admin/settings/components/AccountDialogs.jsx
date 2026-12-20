import { useCallback, useState } from "react";
import Icon from "../../../ui/Icon";
import { BRAND } from "../../../config/brand";
import { createAccount, deleteAccount, setAccountPassword, setAccountRole } from "../../../core/accounts";
import Modal from "../../shell/Modal";
import SelectMenu from "../../shell/SelectMenu";
import CopyButton from "./CopyButton";
import { PasswordField, TextField } from "./Fields";
import { EMAIL_PATTERN, MIN_PASSWORD, generatePassword, loginDetails, signInLink } from "../lib/helpers";

// THE ACCOUNT POPUPS used by Branches and Accounts: new login, new password, remove, change role.
// Each calls onDone(message) after a change (the page then reloads the accounts and shows the message).

const ROLES = [
  { id: "owner", icon: "chart", title: "Owner", text: "Sees the dashboard of every branch." },
  { id: "branch", icon: "store", title: "Branch", text: "Sees the dashboard of one branch only." },
  { id: "admin", icon: "shield", title: "Admin", text: "Everything, including this Settings page." },
];
const NO_ACCESS = { id: "", icon: "lock", title: "No access", text: "Can't sign in. The account stays." };

function RolePicker({ roles, value, onChange }) {
  return (
    <div className="role-cards" role="radiogroup" aria-label="Role">
      {roles.map((role) => (
        <button
          type="button"
          key={role.id || "none"}
          role="radio"
          aria-checked={value === role.id}
          className={value === role.id ? "role-card active" : "role-card"}
          onClick={() => onChange(role.id)}
        >
          <Icon name={role.icon} size={18} />
          <b>{role.title}</b>
          <span>{role.text}</span>
        </button>
      ))}
    </div>
  );
}

function BranchSelect({ branches, value, onChange }) {
  return (
    <div className="set-input">
      <label className="set-label" htmlFor="acct-branch">
        Branch
      </label>
      <SelectMenu
        id="acct-branch"
        variant="field"
        label="Branch"
        icon="pin"
        placeholder="Choose a branch…"
        value={value}
        onChange={onChange}
        options={branches.map((b) => ({
          value: b.id,
          label: b.name,
          dot: b.active ? "open" : "closed",
          tag: b.is_default ? "Main" : b.active ? null : "Closed",
          tagTone: b.active ? undefined : "muted",
          hint: b.active ? "Taking ratings" : "Closed · the login can still see its history",
        }))}
      />
    </div>
  );
}

// The finished view: what to send to the person.
// badge: the big tick on top (off inside the new-branch steps, which already show progress).
export function LoginReady({ email, password, branchName, onClose, badge = true }) {
  const details = loginDetails({ company: BRAND.name, branchName, email, password });
  return (
    <div className="set-ready">
      {badge && (
        <div className="ready-badge" aria-hidden="true">
          <Icon name="check" size={22} />
        </div>
      )}
      <p className="set-desc">Send these details to the person. They can sign in right away.</p>
      <dl className="cred">
        <dt>Sign in at</dt>
        <dd>{signInLink().replace(/^https?:\/\//, "")}</dd>
        <dt>Email</dt>
        <dd>{email}</dd>
        {password && (
          <>
            <dt>Password</dt>
            <dd className="mono">{password}</dd>
          </>
        )}
      </dl>
      <div className="set-actions">
        <CopyButton text={details} label="COPY LOGIN DETAILS" className="tbtn with-icon primary" />
        {onClose && (
          <button type="button" className="tbtn" onClick={onClose}>
            DONE
          </button>
        )}
      </div>
    </div>
  );
}

// NEW LOGIN. fixedBranch: a branch's own login (role "branch", no choice); otherwise pick the role.
export function NewAccountModal({ branches, fixedBranch = null, onClose, onDone }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState(generatePassword);
  const [role, setRole] = useState(fixedBranch ? "branch" : "owner");
  const [branchId, setBranchId] = useState(fixedBranch?.id || "");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null);

  const emailError = !EMAIL_PATTERN.test(email.trim()) ? "Enter a valid email address." : "";
  const passwordError = password.length < MIN_PASSWORD ? `At least ${MIN_PASSWORD} characters.` : "";
  const branchError = role === "branch" && !branchId ? "Choose the branch." : "";
  const branchName = role === "branch" ? branches.find((b) => b.id === branchId)?.name : null;

  async function handleSubmit(event) {
    event.preventDefault();
    setTried(true);
    if (emailError || passwordError || branchError) return;
    setBusy(true);
    setError("");
    const { error: createError } = await createAccount({
      email: email.trim(),
      password,
      role,
      branchId: role === "branch" ? branchId : null,
    });
    setBusy(false);
    if (createError) return setError(createError.message);
    setCreated({ email: email.trim().toLowerCase(), password, branchName });
    onDone(`Login created for ${email.trim().toLowerCase()}`);
  }

  const title = created
    ? "Login created"
    : fixedBranch
      ? <>New login <span className="muted">· {fixedBranch.name}</span></>
      : "New account";

  return (
    <Modal title={title} onClose={onClose} wide>
      {created ? (
        <LoginReady {...created} onClose={onClose} />
      ) : (
        <form className="set-form" onSubmit={handleSubmit} noValidate>
          {fixedBranch ? (
            <p className="set-desc">
              This login sees only {fixedBranch.name}&apos;s dashboard: its reviews, follow-ups and calendar.
            </p>
          ) : (
            <RolePicker roles={ROLES} value={role} onChange={setRole} />
          )}
          {!fixedBranch && role === "branch" && (
            <BranchSelect branches={branches} value={branchId} onChange={setBranchId} />
          )}
          {tried && branchError && <p className="set-hint error">{branchError}</p>}
          <TextField
            label="Email"
            icon="mail"
            type="email"
            autoComplete="off"
            placeholder="manager@example.com"
            value={email}
            autoFocus
            onChange={(event) => setEmail(event.target.value)}
            error={tried ? emailError : ""}
          />
          <PasswordField
            value={password}
            onChange={setPassword}
            error={tried ? passwordError : ""}
            hint="A strong password is filled in. Keep it, or type your own."
          />
          {error && <p className="set-result error">{error}</p>}
          <div className="set-actions end">
            <button type="button" className="tbtn" onClick={onClose}>
              CANCEL
            </button>
            <button type="submit" className="tbtn with-icon primary" disabled={busy}>
              {busy ? <span className="spin" aria-hidden="true" /> : <Icon name="userPlus" size={15} />}
              {busy ? "CREATING…" : "CREATE LOGIN"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

// NEW PASSWORD for someone who forgot theirs.
export function PasswordModal({ account, branchName, onClose, onDone }) {
  const [password, setPassword] = useState(generatePassword);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const tooShort = password.length < MIN_PASSWORD;

  async function handleSubmit(event) {
    event.preventDefault();
    if (tooShort) return;
    setBusy(true);
    setError("");
    const { error: saveError } = await setAccountPassword(account.id, password);
    setBusy(false);
    if (saveError) return setError(saveError.message);
    setSaved(true);
    onDone(`New password saved for ${account.email}`);
  }

  return (
    <Modal title={saved ? "Password changed" : "Set a new password"} onClose={onClose} wide>
      {saved ? (
        <LoginReady email={account.email} password={password} branchName={branchName} onClose={onClose} />
      ) : (
        <form className="set-form" onSubmit={handleSubmit} noValidate>
          <p className="set-desc">
            For <b>{account.email}</b>. Their old password stops working at once.
          </p>
          <PasswordField value={password} onChange={setPassword} error={tooShort ? `At least ${MIN_PASSWORD} characters.` : ""} />
          {error && <p className="set-result error">{error}</p>}
          <div className="set-actions end">
            <button type="button" className="tbtn" onClick={onClose}>
              CANCEL
            </button>
            <button type="submit" className="tbtn with-icon primary" disabled={busy || tooShort}>
              {busy ? <span className="spin" aria-hidden="true" /> : <Icon name="key" size={15} />}
              {busy ? "SAVING…" : "SAVE PASSWORD"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

// REMOVE an account for good.
export function RemoveModal({ account, onClose, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleRemove() {
    setBusy(true);
    setError("");
    const { error: removeError } = await deleteAccount(account.id);
    setBusy(false);
    if (removeError) return setError(removeError.message);
    onDone(`${account.email} was removed`);
    onClose();
  }

  return (
    <Modal title="Remove this account?" onClose={onClose}>
      <p className="set-desc">
        <b>{account.email}</b> won&apos;t be able to sign in any more. Reviews and branches aren&apos;t affected.
      </p>
      {error && <p className="set-result error">{error}</p>}
      <div className="set-actions end">
        <button type="button" className="tbtn" onClick={onClose}>
          CANCEL
        </button>
        <button type="button" className="tbtn with-icon danger-btn" disabled={busy} onClick={handleRemove}>
          {busy ? <span className="spin" aria-hidden="true" /> : <Icon name="trash" size={15} />}
          {busy ? "REMOVING…" : "REMOVE ACCOUNT"}
        </button>
      </div>
    </Modal>
  );
}

// CHANGE ROLE (works without the server function: it runs in the database).
export function RoleModal({ account, branches, onClose, onDone }) {
  const [role, setRole] = useState(account.role || "");
  const [branchId, setBranchId] = useState(account.branch_id || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const unchanged = role === (account.role || "") && (role !== "branch" || branchId === (account.branch_id || ""));

  const save = useCallback(async () => {
    if (role === "branch" && !branchId) return setError("Choose the branch.");
    setBusy(true);
    setError("");
    const { error: saveError } = await setAccountRole(account.id, role || null, role === "branch" ? branchId : null);
    setBusy(false);
    if (saveError) return setError(saveError.message);
    const branch = branches.find((b) => b.id === branchId)?.name;
    const what = { owner: "is now an owner", admin: "is now an admin", branch: `now sees ${branch}`, "": "can no longer sign in" };
    onDone(`${account.email} ${what[role]}`);
    onClose();
  }, [account, branches, role, branchId, onClose, onDone]);

  return (
    <Modal title={<>Change role <span className="muted">· {account.email}</span></>} onClose={onClose} wide>
      <div className="set-form">
        <RolePicker roles={[...ROLES, NO_ACCESS]} value={role} onChange={setRole} />
        {role === "branch" && <BranchSelect branches={branches} value={branchId} onChange={setBranchId} />}
        <p className="set-hint">Applies the next time they sign in, or within 15 minutes if they are signed in now.</p>
        {error && <p className="set-result error">{error}</p>}
        <div className="set-actions end">
          <button type="button" className="tbtn" onClick={onClose}>
            CANCEL
          </button>
          <button type="button" className="tbtn with-icon primary" disabled={busy || unchanged} onClick={save}>
            {busy ? <span className="spin" aria-hidden="true" /> : <Icon name="check" size={15} />}
            {busy ? "SAVING…" : "SAVE ROLE"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
