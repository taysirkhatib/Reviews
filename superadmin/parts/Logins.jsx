import { useEffect, useState } from "react";
import { createAccount, deleteAccount, listAccounts, setAccountPassword } from "../../src/core/accounts";
import { listBranches } from "../../src/core/branches";
import { LOGIN } from "../../src/core/routes";
import { EMAIL_PATTERN, MIN_PASSWORD, copyText, generatePassword, lastSeen } from "../../src/admin/settings/lib/helpers";
import { shopUrl } from "../lib/shops";

// A SHOP'S LOGINS: owners (every branch) and branch logins (one branch). You set each password and send the login
// details yourself; they are shown once, ready to copy.
export default function Logins({ shop, onChange }) {
  const [accounts, setAccounts] = useState(null);
  const [branches, setBranches] = useState([]);
  const [form, setForm] = useState(null); // { email, role, branchId, password }
  const [details, setDetails] = useState(""); // the last login made or password changed, to copy
  const [asking, setAsking] = useState(null); // { id, kind: "password" | "remove" }: waiting for a second click
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () =>
    Promise.all([listAccounts(), listBranches()]).then(([a, b]) => {
      setMessage(a.error?.message || b.error?.message || "");
      if (!a.error) setAccounts(a.data);
      if (!b.error) setBranches(b.data);
    });
  useEffect(() => {
    load();
  }, [shop.id]);

  const branchName = (id) => branches.find((b) => b.id === id)?.name || "";
  const detailsFor = (email, password, branch) =>
    [`${shop.name}${branch ? ` · ${branch}` : ""}`, `Sign in: ${shopUrl(shop.slug, LOGIN)}`, `Email: ${email}`, `Password: ${password}`].join("\n");

  const problem = !form
    ? ""
    : !EMAIL_PATTERN.test(form.email.trim())
      ? "Type the email."
      : form.role === "branch" && !form.branchId
        ? "Pick the branch."
        : form.password.length < MIN_PASSWORD
          ? `The password needs ${MIN_PASSWORD} characters or more.`
          : "";

  // runs one change; on success shows `text` to copy (if any) and reloads the list
  async function run(action, text = "") {
    setBusy(true);
    const { error } = await action();
    setBusy(false);
    if (error) return setMessage(error.message);
    setMessage("");
    setDetails(text);
    setForm(null);
    setAsking(null);
    load();
    onChange?.();
  }

  function create(event) {
    event.preventDefault();
    if (problem || busy) return;
    const email = form.email.trim();
    const branchId = form.role === "branch" ? form.branchId : null;
    run(
      () => createAccount({ email, password: form.password, role: form.role, branchId }),
      detailsFor(email, form.password, branchId && branchName(branchId))
    );
  }

  function newPassword(account) {
    const password = generatePassword();
    run(() => setAccountPassword(account.id, password), detailsFor(account.email, password, branchName(account.branch_id)));
  }

  return (
    <section className="card" aria-labelledby="lg-h">
      <div className="card-head">
        <div>
          <h2 id="lg-h">
            Logins <span className="count">{accounts?.length ?? ""}</span>
          </h2>
          <span className="muted">You set each password and send the login details yourself.</span>
        </div>
        {!form && (
          <button
            type="button"
            className="btn small"
            onClick={() => setForm({ email: "", role: accounts?.length ? "branch" : "owner", branchId: "", password: generatePassword() })}
          >
            + New login
          </button>
        )}
      </div>

      {form && (
        <form className="inline-form" onSubmit={create}>
          <label className="field">
            Email
            <input type="email" autoFocus value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <label className="field">
            Access
            <select
              value={form.role === "owner" ? "owner" : form.branchId}
              onChange={(e) =>
                setForm({ ...form, role: e.target.value === "owner" ? "owner" : "branch", branchId: e.target.value === "owner" ? "" : e.target.value })
              }
            >
              <option value="owner">Owner · all branches</option>
              {form.role === "branch" && !form.branchId && <option value="">Branch: pick one…</option>}
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  Branch · {b.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Password
            <input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </label>
          <div className="row">
            <button className="btn small" disabled={busy || Boolean(problem)}>
              Make login
            </button>
            <button type="button" className="btn small ghost" onClick={() => setForm(null)}>
              Cancel
            </button>
            <span className="muted">{form.email && problem}</span>
          </div>
        </form>
      )}

      {details && (
        <div className="note gold">
          <b>Send these login details</b>
          <pre>{details}</pre>
          <div className="row">
            <button type="button" className="btn small" onClick={() => copyText(details)}>
              Copy
            </button>
            <button type="button" className="link" onClick={() => setDetails("")}>
              Done
            </button>
          </div>
        </div>
      )}

      <div className="scroll">
        <table className="t">
          <thead>
            <tr>
              <th scope="col">Email</th>
              <th scope="col">Access</th>
              <th scope="col">Last sign-in</th>
              <th scope="col">
                <span className="sr">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {(accounts || []).map((account) => (
              <tr key={account.id}>
                <th scope="row">{account.email}</th>
                <td>
                  <span className="pill plain">
                    {account.role === "owner"
                      ? "Owner · all branches"
                      : account.role === "branch"
                        ? `Branch · ${branchName(account.branch_id)}`
                        : "No access"}
                  </span>
                </td>
                <td className="muted">{lastSeen(account.last_sign_in_at).replace(/^Signed in /, "")}</td>
                <td>
                  {asking?.id === account.id ? (
                    <span className="row">
                      <button
                        type="button"
                        className={asking.kind === "remove" ? "btn small red" : "btn small"}
                        disabled={busy}
                        onClick={() => (asking.kind === "remove" ? run(() => deleteAccount(account.id)) : newPassword(account))}
                      >
                        {asking.kind === "remove" ? "Remove for good" : "Change it now"}
                      </button>
                      <button type="button" className="link" onClick={() => setAsking(null)}>
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <span className="row">
                      <button type="button" className="link" onClick={() => setAsking({ id: account.id, kind: "password" })}>
                        New password
                      </button>
                      <button type="button" className="link red" onClick={() => setAsking({ id: account.id, kind: "remove" })}>
                        Remove
                      </button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {accounts && !accounts.length && <p className="empty">No logins yet. Make the owner&apos;s first.</p>}
      </div>
      <p className="msg error" role="status">
        {message}
      </p>
    </section>
  );
}
