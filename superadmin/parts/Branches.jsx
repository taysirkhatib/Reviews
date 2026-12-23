import { useEffect, useState } from "react";
import { addBranch, listBranches, updateBranch } from "../../src/core/branches";
import { codeProblem, slugify } from "../../src/admin/settings/lib/helpers";
import { shopHost } from "../lib/shops";

// A SHOP'S BRANCHES: the list, renaming, and new ones (a name and the link name in its QR codes). Closing a branch
// and the QR codes themselves are in the shop's own Settings, which prints them in the shop's look.
export default function Branches({ shop, onChange }) {
  const [branches, setBranches] = useState(null);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(null); // { id, name } or { id: "new", name, code }
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listBranches().then(({ data, error }) => (error ? setMessage(error.message) : setBranches(data)));
  }, [shop.id]);

  const isNew = editing?.id === "new";
  const problem = !editing
    ? ""
    : !editing.name.trim()
      ? "Type a name."
      : isNew
        ? codeProblem(editing.code, branches)
        : "";

  async function save(event) {
    event.preventDefault();
    if (problem || busy) return;
    setBusy(true);
    const name = editing.name.trim();
    const { data, error } = isNew ? await addBranch({ name, code: editing.code }) : await updateBranch(editing.id, { name });
    setBusy(false);
    if (error) return setMessage(error.message);
    setBranches((list) => (isNew ? [...list, data] : list.map((b) => (b.id === data.id ? data : b))));
    setEditing(null);
    setMessage("");
    onChange?.();
  }

  return (
    <section className="card" aria-labelledby="br-h">
      <div className="card-head">
        <h2 id="br-h">
          Branches <span className="count">{branches?.length ?? ""}</span>
        </h2>
        {!isNew && (
          <button type="button" className="btn small" onClick={() => setEditing({ id: "new", name: "", code: "" })}>
            + New branch
          </button>
        )}
      </div>
      {isNew && (
        <form className="inline-form" onSubmit={save}>
          <label className="field">
            Name
            <input
              autoFocus
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value, code: slugify(e.target.value) })}
            />
          </label>
          <label className="field">
            Link name
            <input value={editing.code} onChange={(e) => setEditing({ ...editing, code: e.target.value.toLowerCase() })} />
          </label>
          <div className="row">
            <button className="btn small" disabled={busy || Boolean(problem)}>
              Add branch
            </button>
            <button type="button" className="btn small ghost" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <span className="muted">{editing.name && problem}</span>
          </div>
        </form>
      )}
      <div className="scroll">
        <table className="t">
          <thead>
            <tr>
              <th scope="col">Branch</th>
              <th scope="col">Rating link</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="sr">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {(branches || []).map((branch) =>
              editing?.id === branch.id ? (
                <tr key={branch.id}>
                  <td colSpan={4}>
                    <form className="row" onSubmit={save}>
                      <input
                        autoFocus
                        aria-label="Branch name"
                        value={editing.name}
                        onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                      />
                      <button className="btn small" disabled={busy || Boolean(problem)}>
                        Save
                      </button>
                      <button type="button" className="btn small ghost" onClick={() => setEditing(null)}>
                        Cancel
                      </button>
                    </form>
                  </td>
                </tr>
              ) : (
                <tr key={branch.id}>
                  <th scope="row">{branch.name}</th>
                  <td className="muted">
                    {shopHost(shop.slug)}
                    {branch.is_default ? "" : `/?branch=${branch.code}`}
                  </td>
                  <td>
                    <span className={branch.active ? "pill active" : "pill suspended"}>
                      {branch.active ? "Taking ratings" : "Closed"}
                    </span>
                  </td>
                  <td>
                    <button type="button" className="link" onClick={() => setEditing({ id: branch.id, name: branch.name })}>
                      Rename
                    </button>
                  </td>
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>
      <p className="msg error" role="status">
        {message}
      </p>
    </section>
  );
}
