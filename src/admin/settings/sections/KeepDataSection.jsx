import { useEffect, useRef, useState } from "react";
import Icon from "../../../ui/Icon";
import { countReviews, getAllReviews, getCleanupStatus } from "../../../core/reviews";
import { fetchRetentionSettings, saveRetentionSettings } from "../../../core/siteSettings";
import { KEEP_CHOICES, keepCutoff, keepLabel, readKeep } from "../../../core/retention";
import { SETTINGS, isMissingSetup } from "../../../errors";
import { formatDate } from "../../../core/format";
import { exportCsv } from "../../exports/csv";
import Notice from "../components/Notice";

const reviewsWord = (n) => `${n} ${n === 1 ? "review" : "reviews"}`;

// KEEP REVIEWS: how long the database keeps reviews (src/core/retention.js). Every night it deletes the ones
// older than that (end of supabase/schema.sql), so it always holds the last year (or the period chosen).
// The admin picks the period; the card says how many reviews the next night would delete, offers them as a
// CSV first, and shows whether the nightly run is set up in Supabase and what it did last. While the saved choice
// loads, the card is already there at its full size (shimmering lines for its words), so nothing below it jumps.
export default function KeepDataSection({ branches = [], notify }) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [missing, setMissing] = useState(false); // the database needs schema.sql run again
  const [saved, setSaved] = useState(readKeep(null));
  const [draft, setDraft] = useState(readKeep(null));
  const [status, setStatus] = useState(null); // { scheduled, last_run, last_deleted } | null (unknown)
  const [count, setCount] = useState(null); // reviews older than the draft period (null = counting)
  const [busy, setBusy] = useState(""); // "" | "save" | "backup"
  const [result, setResult] = useState(null); // { tone, text }
  const request = useRef(0);

  useEffect(() => {
    let alive = true;
    Promise.all([fetchRetentionSettings(10000), getCleanupStatus()]).then(([settings, cleanup]) => {
      if (!alive) return;
      if (settings.error && !isMissingSetup(settings.error)) setLoadError(settings.error.message);
      const months = readKeep(settings.error ? null : settings.data);
      setSaved(months);
      setDraft(months);
      if (cleanup.error) setMissing(isMissingSetup(cleanup.error));
      else setStatus(cleanup.data);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  // How many reviews are older than the chosen period (the next night deletes them).
  useEffect(() => {
    if (loading) return undefined;
    const cutoff = keepCutoff(draft);
    const id = ++request.current;
    if (!cutoff) {
      setCount(0);
      return undefined;
    }
    setCount(null);
    countReviews(null, cutoff.toISOString()).then(({ count: n, error }) => {
      if (id === request.current) setCount(error ? 0 : n || 0);
    });
    return undefined;
  }, [draft, loading]);

  const dirty = draft !== saved;
  const cutoff = keepCutoff(draft);

  function pick(months) {
    setResult(null);
    setDraft(months);
  }

  async function handleSave() {
    setBusy("save");
    setResult(null);
    const { error } = await saveRetentionSettings(draft);
    setBusy("");
    if (error) {
      const denied = error.code === "42501" || /row-level security/i.test(error.message || "");
      return setResult({ tone: "error", text: denied ? "Only the super admin can change this." : error.message });
    }
    setSaved(draft);
    notify(draft ? `Reviews are now kept for ${keepLabel(draft)}.` : "Reviews are now kept forever.");
  }

  async function handleBackup() {
    setBusy("backup");
    setResult(null);
    const { data, error } = await getAllReviews(null, cutoff.toISOString());
    setBusy("");
    if (error) return setResult({ tone: "error", text: SETTINGS.downloadFailed(error.message) });
    const names = new Map(branches.map((b) => [b.id, b.name]));
    exportCsv(data, `before-${cutoff.toLocaleDateString("en-CA")}`, branches.length > 1 ? (id) => names.get(id) || "" : null);
    setResult({ tone: "info", text: `Downloaded ${reviewsWord(data.length)} as a CSV file.` });
  }

  let preview;
  if (!draft) {
    preview = <p className="set-preview-text">Nothing is deleted automatically.</p>;
  } else if (count === null) {
    preview = (
      <p className="set-preview-text">
        <span className="spin" aria-hidden="true" /> Counting…
      </p>
    );
  } else if (count === 0) {
    preview = (
      <div>
        <p className="set-count empty">Nothing to delete tonight</p>
        <p className="set-range">No review is older than {keepLabel(draft)}.</p>
      </div>
    );
  } else {
    preview = (
      <>
        <div>
          <p className="set-count">
            {count}
            <small>{count === 1 ? "review" : "reviews"} will be deleted tonight</small>
          </p>
          <p className="set-range">Every review sent before {formatDate(cutoff.toISOString())}</p>
        </div>
        <button type="button" className="tbtn with-icon" onClick={handleBackup} disabled={Boolean(busy)}>
          {busy === "backup" ? <span className="spin" aria-hidden="true" /> : <Icon name="download" size={15} />}
          {busy === "backup" ? "PREPARING…" : "DOWNLOAD CSV FIRST"}
        </button>
      </>
    );
  }

  return (
    <div className="panel set-card keep-card" aria-busy={loading}>
      <div className="set-card-head">
        <span className="set-icon" aria-hidden="true">
          <Icon name="calendar" size={18} />
        </span>
        <div>
          <h3>KEEP REVIEWS</h3>
          <p className="set-desc">
            {loading ? (
              <>
                <span className="keep-sk" />
                <span className="keep-sk" />
                <span className="keep-sk" />
              </>
            ) : saved
              ? `Reviews are kept for ${keepLabel(saved)}. Every night the ones older than that are deleted automatically, so the database always holds the last ${keepLabel(saved).replace(/^1 /, "")}.`
              : "Reviews are kept forever: nothing is deleted automatically."}
          </p>
        </div>
      </div>

      {loadError && <p className="set-result error">{SETTINGS.loadFailed("this setting", loadError)}</p>}

      <div className="set-fields">
        <div className="set-field">
          <span className="set-label" id="keep-label">
            Keep reviews for
          </span>
          <div className="chips" role="radiogroup" aria-labelledby="keep-label">
            {KEEP_CHOICES.map((months) => (
              <button
                key={months}
                type="button"
                role="radio"
                aria-checked={!loading && draft === months}
                className={!loading && draft === months ? "chip active" : "chip"}
                disabled={Boolean(busy) || loading}
                onClick={() => pick(months)}
              >
                {keepLabel(months)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={draft && count > 0 ? "set-preview has-rows" : "set-preview"} aria-live="polite">
        {preview}
      </div>

      {dirty && (
        <div className="keep-save">
          <span className="set-hint">
            {draft && draft < saved ? "A shorter period deletes more reviews tonight, and they can't be brought back." : "Not saved yet."}
          </span>
          <span className="keep-save-actions">
            <button type="button" className="tbtn" disabled={Boolean(busy)} onClick={() => pick(saved)}>
              CANCEL
            </button>
            <button type="button" className="tbtn with-icon primary" disabled={Boolean(busy) || missing} onClick={handleSave}>
              <Icon name="check" size={15} />
              {busy === "save" ? "SAVING…" : "SAVE"}
            </button>
          </span>
        </div>
      )}

      {missing ? (
        <Notice tone="setup" title="One-time database update">
          In Supabase, open <b>SQL Editor</b> and run <code>supabase/schema.sql</code> again to switch on the nightly
          clean-up, then reload this page.
        </Notice>
      ) : status && !status.scheduled ? (
        <Notice tone="warn" title="The nightly clean-up isn't running yet">
          In Supabase, open <b>Database → Extensions</b>, turn on <b>pg_cron</b>, then run <code>supabase/schema.sql</code>{" "}
          again in the SQL Editor. Until then nothing is deleted automatically.
        </Notice>
      ) : status?.last_run ? (
        <p className="set-hint keep-last">
          Last clean-up: {formatDate(status.last_run)} · {status.last_deleted ? `${reviewsWord(status.last_deleted)} deleted` : "nothing to delete"}
        </p>
      ) : status ? (
        <p className="set-hint keep-last">The first clean-up runs tonight.</p>
      ) : loading ? (
        <p className="set-hint keep-last">&nbsp;</p>
      ) : null}

      {result && (
        <p className={`set-result ${result.tone}`} role={result.tone === "error" ? "alert" : "status"}>
          {result.text}
        </p>
      )}
    </div>
  );
}
