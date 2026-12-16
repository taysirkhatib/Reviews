import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "../../../ui/Icon";
import { countReviews, deleteReviews, getAllReviews } from "../../../core/reviews";
import { formatDate } from "../../../core/format";
import { exportCsv } from "../../exports/csv";
import { SETTINGS } from "../../../errors";

const MODES = [
  ["older", "Older than"],
  ["recent", "From the last"],
];
const PERIODS = [
  [1, "1 day"],
  [7, "1 week"],
  [30, "1 month"],
  [365, "1 year"],
];
const DAY_MS = 864e5;
const CONFIRM_WORD = "DELETE";

const periodLabel = (days) => PERIODS.find(([d]) => d === days)[1];

// One row of choice chips (only one active).
function Choice({ label, options, value, onChange, disabled }) {
  return (
    <div className="set-field">
      <span className="set-label">{label}</span>
      <div className="chips" role="group" aria-label={label}>
        {options.map(([option, text]) => (
          <button
            key={option}
            type="button"
            className={value === option ? "chip active" : "chip"}
            aria-pressed={value === option}
            disabled={disabled}
            onClick={() => onChange(option)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

// CLEAR DATA: permanently deletes old (or recent) reviews from Supabase to free space.
// 1. pick what to delete → 2. see how many reviews that is (counted live) → 3. optionally download them
// as a CSV backup → 4. type DELETE to confirm. The database only allows this for admins (roles.sql).
// branches: with several, the reviews of one branch or of all can be chosen.
export default function ClearDataSection({ branches = [] }) {
  const [scope, setScope] = useState("all"); // "all" or a branch id
  const [mode, setMode] = useState("older");
  const [period, setPeriod] = useState(365);
  const [count, setCount] = useState(null); // null = counting
  const [countError, setCountError] = useState("");
  const [recount, setRecount] = useState(0);
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(""); // "" | "backup" | "delete"
  const [result, setResult] = useState(null); // { tone: "success" | "error" | "info", text }
  const request = useRef(0);

  const multiBranch = branches.length > 1;
  const branchId = multiBranch && scope !== "all" ? scope : null;
  const branchName = branchId ? branches.find((b) => b.id === branchId)?.name : null;

  // What is being previewed: { from, to, cutoff }. Worked out straight from the choice (and again after a
  // delete, for a fresh cutoff), so it is always there when the count arrives, however fast.
  const target = useMemo(() => {
    const cutoff = new Date(Date.now() - period * DAY_MS);
    const iso = cutoff.toISOString();
    return mode === "older" ? { from: null, to: iso, cutoff } : { from: iso, to: null, cutoff };
  }, [mode, period, recount]);

  // Count the matching reviews whenever the choice changes (and after a delete).
  useEffect(() => {
    const id = ++request.current;
    setCount(null);
    setCountError("");
    setConfirmText("");
    countReviews(target.from, target.to, branchId).then(({ count: n, error }) => {
      if (id !== request.current) return; // the choice changed meanwhile
      if (error) setCountError(error.message);
      else setCount(n || 0);
    });
  }, [target, branchId]);

  const choose = (setter) => (value) => {
    setResult(null);
    setter(value);
  };

  const label = `${branchName ? `at ${branchName} ` : ""}${mode === "older" ? "older than" : "from the last"} ${periodLabel(period)}`;
  const reviewsWord = (n) => `${n} ${n === 1 ? "review" : "reviews"}`;
  const confirmed = confirmText.trim().toUpperCase() === CONFIRM_WORD;
  const ready = count > 0 && !busy;

  async function handleBackup() {
    setBusy("backup");
    setResult(null);
    const { data, error } = await getAllReviews(target.from, target.to, branchId);
    setBusy("");
    if (error) return setResult({ tone: "error", text: SETTINGS.downloadFailed(error.message) });
    const day = target.cutoff.toLocaleDateString("en-CA");
    const names = new Map(branches.map((b) => [b.id, b.name]));
    const where = branchName ? `${branches.find((b) => b.id === branchId).code}-` : "";
    exportCsv(data, `${where}${mode === "older" ? "before" : "since"}-${day}`, multiBranch ? (id) => names.get(id) || "" : null);
    setResult({ tone: "info", text: `Downloaded ${reviewsWord(data.length)} as a CSV file.` });
  }

  async function handleDelete(event) {
    event.preventDefault();
    if (!ready || !confirmed) return;
    setBusy("delete");
    setResult(null);
    const { count: deleted, error } = await deleteReviews(target.from, target.to, branchId);
    setBusy("");
    if (error) return setResult({ tone: "error", text: error.message });
    if (!deleted) {
      return setResult({
        tone: "error",
        text: "Nothing was deleted. Check that this account has the admin role in Supabase (supabase/roles.sql), then sign out and in again.",
      });
    }
    setResult({ tone: "success", text: `Deleted ${reviewsWord(deleted)} ${label}.` });
    setRecount((n) => n + 1);
  }

  let preview;
  if (countError) {
    preview = <p className="set-preview-text">{SETTINGS.countFailed(countError)}</p>;
  } else if (count === null) {
    preview = (
      <p className="set-preview-text">
        <span className="spin" aria-hidden="true" /> Counting…
      </p>
    );
  } else if (count === 0) {
    preview = (
      <div>
        <p className="set-count empty">Nothing to delete</p>
        <p className="set-range">No reviews {label}.</p>
      </div>
    );
  } else {
    preview = (
      <>
        <div>
          <p className="set-count">
            {count}
            <small>{count === 1 ? "review" : "reviews"} will be deleted</small>
          </p>
          <p className="set-range">
            Every review {branchName ? `at ${branchName} ` : multiBranch ? "at every branch " : ""}sent{" "}
            {mode === "older" ? "before" : "since"} {formatDate(target.cutoff.toISOString())}
          </p>
        </div>
        <button type="button" className="tbtn with-icon" onClick={handleBackup} disabled={Boolean(busy)}>
          {busy === "backup" ? <span className="spin" aria-hidden="true" /> : <Icon name="download" size={15} />}
          {busy === "backup" ? "PREPARING…" : "DOWNLOAD CSV FIRST"}
        </button>
      </>
    );
  }

  return (
    <div className="panel set-card">
      <div className="set-card-head">
        <span className="set-icon danger" aria-hidden="true">
          <Icon name="trash" size={18} />
        </span>
        <div>
          <h3>CLEAR DATA</h3>
          <p className="set-desc">
            Permanently delete reviews to free space in the database. This can&apos;t be undone, so download a
            copy first if you may need them.
          </p>
        </div>
      </div>

      <div className="set-fields">
        {multiBranch && (
          <Choice
            label="Branch"
            options={[["all", "All branches"], ...branches.map((b) => [b.id, b.name])]}
            value={scope}
            onChange={choose(setScope)}
            disabled={Boolean(busy)}
          />
        )}
        <Choice label="Delete reviews" options={MODES} value={mode} onChange={choose(setMode)} disabled={Boolean(busy)} />
        <Choice label="Period" options={PERIODS} value={period} onChange={choose(setPeriod)} disabled={Boolean(busy)} />
      </div>

      <div className={count > 0 ? "set-preview has-rows" : "set-preview"} aria-live="polite">
        {preview}
      </div>

      {count > 0 && (
        <form className="set-confirm" onSubmit={handleDelete}>
          <label className="set-label" htmlFor="clear-confirm">
            Type <b>{CONFIRM_WORD}</b> to confirm
          </label>
          <div className="set-confirm-row">
            <input
              id="clear-confirm"
              type="text"
              autoComplete="off"
              spellCheck={false}
              placeholder={CONFIRM_WORD}
              value={confirmText}
              disabled={Boolean(busy)}
              onChange={(event) => setConfirmText(event.target.value)}
            />
            <button type="submit" className="tbtn with-icon danger-btn" disabled={!ready || !confirmed}>
              {busy === "delete" ? <span className="spin" aria-hidden="true" /> : <Icon name="trash" size={15} />}
              {busy === "delete" ? "DELETING…" : `DELETE ${reviewsWord(count).toUpperCase()}`}
            </button>
          </div>
        </form>
      )}

      {result && (
        <p className={`set-result ${result.tone}`} role={result.tone === "error" ? "alert" : "status"}>
          {result.text}
        </p>
      )}
    </div>
  );
}
