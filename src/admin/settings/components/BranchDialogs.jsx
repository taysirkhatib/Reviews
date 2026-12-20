import { useEffect, useState } from "react";
import Icon from "../../../ui/Icon";
import { addBranch, deleteBranch, updateBranch } from "../../../core/branches";
import { countReviews, getAllReviews } from "../../../core/reviews";
import { exportCsv } from "../../exports/csv";
import { clearContacts } from "../../dashboard/lib/contactsCache";
import { branchErrorText } from "../../../errors";
import { createAccount } from "../../../core/accounts";
import Modal from "../../shell/Modal";
import { LoginReady } from "./AccountDialogs";
import { BranchQrs } from "./BranchCard";
import { PasswordField, TextField } from "./Fields";
import Notice from "./Notice";
import {
  EMAIL_PATTERN,
  MIN_PASSWORD,
  codeProblem,
  generatePassword,
  reviewLink,
  shortLink,
  slugify,
} from "../lib/helpers";

const STEPS = ["Branch", "Login", "Ready"];

function Steps({ step }) {
  return (
    <ol className="steps" aria-label="Steps">
      {STEPS.map((label, i) => (
        <li key={label} className={i < step ? "done" : i === step ? "now" : ""} aria-current={i === step ? "step" : undefined}>
          <span>{i < step ? <Icon name="check" size={12} /> : i + 1}</span>
          {label}
        </li>
      ))}
    </ol>
  );
}

// NEW BRANCH in three steps: 1. name + link name → 2. its login (optional) → 3. QR code, link and login
// details, ready to print and send.
export function NewBranchWizard({ branches, canCreateLogins, onClose, onBranchAdded, onLoginAdded }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [codeEdited, setCodeEdited] = useState(false);
  const [withLogin, setWithLogin] = useState(canCreateLogins);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState(generatePassword);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [branch, setBranch] = useState(null); // once created
  const [login, setLogin] = useState(null); // { email, password } once created
  const [loginError, setLoginError] = useState("");

  const cleanName = name.trim();
  const nameError = !cleanName ? "Give the branch a name." : cleanName.length > 60 ? "60 characters at most." : "";
  const codeError = codeProblem(code, branches);
  const emailError = !EMAIL_PATTERN.test(email.trim()) ? "Enter a valid email address." : "";
  const passwordError = password.length < MIN_PASSWORD ? `At least ${MIN_PASSWORD} characters.` : "";
  const preview = reviewLink({ code: code || "…", is_default: false });

  function changeName(value) {
    setName(value);
    if (!codeEdited) setCode(slugify(value));
  }

  function next(event) {
    event.preventDefault();
    setTried(true);
    if (nameError || codeError) return;
    setTried(false);
    setStep(1);
  }

  async function create(event) {
    event.preventDefault();
    setTried(true);
    if (withLogin && (emailError || passwordError)) return;
    setBusy(true);
    setError("");

    // the branch (once, even if the login below fails and they try again)
    let created = branch;
    if (!created) {
      const { data, error: addError } = await addBranch({ name: cleanName, code });
      if (addError) {
        setBusy(false);
        setError(branchErrorText(addError));
        if (addError.code === "23505") setStep(0);
        return;
      }
      created = data;
      setBranch(data);
      onBranchAdded(data);
    }

    if (withLogin) {
      const { error: createError } = await createAccount({
        email: email.trim(),
        password,
        role: "branch",
        branchId: created.id,
      });
      if (createError) {
        setBusy(false);
        setLoginError(createError.message);
        return; // stay here: fix the email and try again, or skip
      }
      setLogin({ email: email.trim().toLowerCase(), password });
      onLoginAdded();
    }
    setBusy(false);
    setStep(2);
  }

  const title =
    step === 2 ? (
      <>
        <span className="muted">Ready ·</span> {branch.name}
      </>
    ) : (
      "New branch"
    );

  return (
    <Modal title={title} onClose={onClose} wide>
      <Steps step={step} />

      {step === 0 && (
        <form className="set-form" onSubmit={next} noValidate>
          <TextField
            label="Branch name"
            icon="store"
            placeholder="e.g. Downtown"
            value={name}
            maxLength={60}
            autoFocus
            onChange={(event) => changeName(event.target.value)}
            error={tried ? nameError : ""}
            hint="Shown to customers under the logo, and in the dashboard."
          />
          <TextField
            label="Link name"
            icon="link"
            value={code}
            maxLength={40}
            spellCheck={false}
            autoCapitalize="none"
            onChange={(event) => {
              setCodeEdited(true);
              setCode(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
            }}
            error={(tried || code) && codeError ? codeError : ""}
            hint={<>The branch&apos;s review link: <b>{shortLink(preview)}</b></>}
          />
          {error && <p className="set-result error">{error}</p>}
          <div className="set-actions end">
            <button type="button" className="tbtn" onClick={onClose}>
              CANCEL
            </button>
            <button type="submit" className="tbtn with-icon primary">
              NEXT
              <Icon name="chevronRight" size={15} />
            </button>
          </div>
        </form>
      )}

      {step === 1 && (
        <form className="set-form" onSubmit={create} noValidate>
          {canCreateLogins ? (
            <>
              <label className="set-switch">
                <input type="checkbox" checked={withLogin} disabled={Boolean(branch)} onChange={(event) => setWithLogin(event.target.checked)} />
                <span className="switch" aria-hidden="true" />
                <span>
                  <b>Create a login for {cleanName}</b>
                  <small>The branch manager signs in with it and sees only this branch&apos;s dashboard.</small>
                </span>
              </label>
              {withLogin && (
                <>
                  <TextField
                    label="Email"
                    icon="mail"
                    type="email"
                    autoComplete="off"
                    placeholder="manager@example.com"
                    value={email}
                    autoFocus
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setLoginError("");
                    }}
                    error={tried ? emailError || loginError : loginError}
                  />
                  <PasswordField value={password} onChange={setPassword} error={tried ? passwordError : ""} />
                </>
              )}
            </>
          ) : (
            <Notice tone="setup" title="Logins can be added later">
              Creating logins from here needs the one-time server function set-up (see the note on the Branches
              page). The branch, its link and QR code work without it.
            </Notice>
          )}
          {branch && loginError && (
            <p className="set-hint">{branch.name} is saved. Fix the email and try again, or skip the login for now.</p>
          )}
          {error && <p className="set-result error">{error}</p>}
          <div className="set-actions end">
            {branch ? (
              <button type="button" className="tbtn" onClick={() => setStep(2)}>
                SKIP LOGIN
              </button>
            ) : (
              <button type="button" className="tbtn with-icon" onClick={() => setStep(0)}>
                <Icon name="chevronLeft" size={15} />
                BACK
              </button>
            )}
            <button type="submit" className="tbtn with-icon primary" disabled={busy}>
              {busy ? <span className="spin" aria-hidden="true" /> : <Icon name="check" size={15} />}
              {busy ? "CREATING…" : branch ? "CREATE LOGIN" : "CREATE BRANCH"}
            </button>
          </div>
        </form>
      )}

      {step === 2 && branch && (
        <div className="set-form">
          <p className="set-desc">
            Print the two QR codes: in-house for the tables and counter, takeaway / delivery for bags and the window.
            Ratings sent from them go to <b>{branch.name}</b>.
          </p>
          <BranchQrs branch={branch} primary />
          {login ? (
            <div className="ready-login">
              <h4 className="set-group-title">LOGIN FOR {branch.name.toUpperCase()}</h4>
              <LoginReady email={login.email} password={login.password} branchName={branch.name} badge={false} />
            </div>
          ) : (
            <p className="set-hint">No login yet: add one any time with ADD LOGIN on the branch&apos;s card.</p>
          )}
          <div className="set-actions end">
            <button type="button" className="tbtn with-icon" onClick={onClose}>
              <Icon name="check" size={15} />
              DONE
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

// RENAME a branch (its link name stays, so printed QR codes keep working).
export function RenameModal({ branch, onClose, onSaved }) {
  const [name, setName] = useState(branch.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const clean = name.trim();

  async function handleSubmit(event) {
    event.preventDefault();
    if (!clean || clean === branch.name) return;
    setBusy(true);
    const { data, error: saveError } = await updateBranch(branch.id, { name: clean });
    setBusy(false);
    if (saveError) return setError(branchErrorText(saveError));
    onSaved(data, `Renamed to ${data.name}`);
    onClose();
  }

  return (
    <Modal title="Rename branch" onClose={onClose}>
      <form className="set-form" onSubmit={handleSubmit} noValidate>
        <TextField
          label="Branch name"
          icon="store"
          value={name}
          maxLength={60}
          autoFocus
          onChange={(event) => setName(event.target.value)}
          error={!clean ? "Give the branch a name." : ""}
          hint="Its link and printed QR codes stay the same."
        />
        {error && <p className="set-result error">{error}</p>}
        <div className="set-actions end">
          <button type="button" className="tbtn" onClick={onClose}>
            CANCEL
          </button>
          <button type="submit" className="tbtn with-icon primary" disabled={busy || !clean || clean === branch.name}>
            {busy ? <span className="spin" aria-hidden="true" /> : <Icon name="check" size={15} />}
            {busy ? "SAVING…" : "SAVE"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// CLOSE (or reopen) a branch: its link stops (or starts again) taking ratings; history and logins stay.
export function ToggleBranchModal({ branch, onClose, onSaved }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const closing = branch.active;

  async function handleConfirm() {
    setBusy(true);
    const { data, error: saveError } = await updateBranch(branch.id, { active: !closing });
    setBusy(false);
    if (saveError) return setError(branchErrorText(saveError));
    onSaved(data, closing ? `${branch.name} is closed` : `${branch.name} is taking ratings again`);
    onClose();
  }

  return (
    <Modal title={closing ? `Close ${branch.name}?` : `Reopen ${branch.name}?`} onClose={onClose}>
      <p className="set-desc">
        {closing
          ? "Its QR code stops taking ratings (customers see a short note instead). Its reviews and logins stay, and you can reopen it any time."
          : `Its QR code takes ratings again, filed under ${branch.name}.`}
      </p>
      {error && <p className="set-result error">{error}</p>}
      <div className="set-actions end">
        <button type="button" className="tbtn" onClick={onClose}>
          CANCEL
        </button>
        <button type="button" className={closing ? "tbtn with-icon danger-btn" : "tbtn with-icon primary"} disabled={busy} onClick={handleConfirm}>
          {busy ? <span className="spin" aria-hidden="true" /> : <Icon name="power" size={15} />}
          {closing ? "CLOSE BRANCH" : "REOPEN BRANCH"}
        </button>
      </div>
    </Modal>
  );
}

// DELETE BRANCH: removes the branch and every review filed under it, for good. Shows how many reviews go,
// offers them as a CSV first, and asks for the branch's name to be typed. A branch that still has logins
// can't be deleted (the database refuses it too): remove them on its card first.
// logins: how many branch logins belong to it; multiBranch: add a branch column to the CSV.
export function DeleteBranchModal({ branch, logins, multiBranch, onClose, onDeleted }) {
  const [count, setCount] = useState(null); // null while counting
  const [busy, setBusy] = useState(""); // "backup" | "delete" | ""
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const reviewsWord = (n) => `${n.toLocaleString()} ${n === 1 ? "review" : "reviews"}`;
  const confirmed = typed.trim().toLowerCase() === branch.name.trim().toLowerCase();
  const blocked = logins > 0;

  useEffect(() => {
    countReviews(null, null, branch.id).then(({ count: n, error: countError }) => {
      if (countError) setError(countError.message);
      else setCount(n || 0);
    });
  }, [branch.id]);

  async function handleBackup() {
    setBusy("backup");
    setError("");
    const { data, error: loadError } = await getAllReviews(null, null, branch.id);
    setBusy("");
    if (loadError) return setError(loadError.message);
    exportCsv(data, `${branch.code}-all`, multiBranch ? () => branch.name : null);
    setInfo(`Downloaded ${reviewsWord(data.length)} as a CSV file.`);
  }

  async function handleDelete(event) {
    event.preventDefault();
    if (!confirmed || blocked || busy) return;
    setBusy("delete");
    setError("");
    const { data: deleted, error: deleteError } = await deleteBranch(branch.id);
    setBusy("");
    if (deleteError) {
      const missing = deleteError.code === "PGRST202" || /admin_delete_branch/.test(deleteError.message || "");
      return setError(
        missing
          ? "The database isn't ready for this yet: run supabase/roles.sql again in Supabase's SQL Editor, then try again."
          : branchErrorText(deleteError)
      );
    }
    clearContacts(); // the Customers tab's kept list may hold this branch's customers
    onDeleted(`${branch.name} deleted${deleted ? ` with ${reviewsWord(deleted)}` : ""}`);
    onClose();
  }

  return (
    <Modal title={`Delete ${branch.name}?`} onClose={onClose}>
      <p className="set-desc">
        The branch, its QR codes and links, and{" "}
        <b>{count === null ? "all its reviews" : count === 0 ? "its reviews (it has none)" : `all ${reviewsWord(count)} filed under it`}</b>{" "}
        are deleted for good. This can&apos;t be undone. To stop ratings but keep the reviews, close the branch instead.
      </p>
      {blocked && (
        <p className="set-result error" role="alert">
          This branch still has {logins === 1 ? "a login" : `${logins} logins`}. Remove {logins === 1 ? "it" : "them"} on the
          branch&apos;s card first, then delete the branch.
        </p>
      )}
      {!blocked && count > 0 && (
        <button type="button" className="tbtn with-icon" onClick={handleBackup} disabled={Boolean(busy)}>
          {busy === "backup" ? <span className="spin" aria-hidden="true" /> : <Icon name="download" size={15} />}
          {busy === "backup" ? "PREPARING…" : "DOWNLOAD ITS REVIEWS FIRST (CSV)"}
        </button>
      )}
      {info && <p className="set-result info" role="status">{info}</p>}
      {!blocked && (
        <form className="set-confirm" onSubmit={handleDelete}>
          <label className="set-label" htmlFor="delete-branch-confirm">
            Type <b>{branch.name}</b> to confirm
          </label>
          <div className="set-confirm-row">
            <input
              id="delete-branch-confirm"
              type="text"
              autoComplete="off"
              spellCheck={false}
              placeholder={branch.name}
              value={typed}
              disabled={Boolean(busy)}
              onChange={(event) => setTyped(event.target.value)}
            />
            <button type="submit" className="tbtn with-icon danger-btn" disabled={!confirmed || count === null || Boolean(busy)}>
              {busy === "delete" ? <span className="spin" aria-hidden="true" /> : <Icon name="trash" size={15} />}
              {busy === "delete" ? "DELETING…" : "DELETE BRANCH"}
            </button>
          </div>
        </form>
      )}
      {error && <p className="set-result error" role="alert">{error}</p>}
      <div className="set-actions end">
        <button type="button" className="tbtn" onClick={onClose}>
          CANCEL
        </button>
      </div>
    </Modal>
  );
}
