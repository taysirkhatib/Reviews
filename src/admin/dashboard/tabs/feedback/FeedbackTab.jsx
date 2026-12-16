import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Icon from "../../../../ui/Icon";
import { formatDate } from "../../../../core/format";
import { getFeedback, markHandled, onFeedbackChange } from "../../../../core/feedback";
import { FEEDBACK_LEVELS, levelOf } from "../../../../core/pages";
import { DASHBOARD, isMissingSetup } from "../../../../errors";
import "./Feedback.css";

const iso = (date) => (date ? date.toISOString() : null);
const HOUR = 3600000;
const POLL_MS = 30000; // a quiet check for new messages (a backup for Supabase Realtime); paused while hidden

// The two tabs: suggestions most wanted first, complaints worst first
const LANES = [
  { kind: "suggestion", title: "Suggestions", one: "suggestion", icon: "sparkle", order: "most wanted first", none: "No suggestions in this period." },
  { kind: "complaint", title: "Complaints", one: "complaint", icon: "alert", order: "worst first", none: "No complaints in this period." },
];

// open first; then the most wanted / worst; then the newest
const byUrgency = (a, b) => Number(a.handled) - Number(b.handled) || b.lv - a.lv || new Date(b.created_at) - new Date(a.created_at);

// "Today, 14:05", "12 Mar 2026, 09:12": when a message came in, for the reading pane
function received(value) {
  const then = new Date(value);
  const time = then.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return then.toDateString() === new Date().toDateString() ? `Today, ${time}` : formatDate(value);
}

const Level = ({ lv }) => (
  <span className="fbl-dots" aria-hidden="true">
    {[1, 2, 3].map((i) => (
      <i key={i} className={i <= lv ? "on" : undefined} />
    ))}
  </span>
);

// "5 min ago", "3 h ago", "Yesterday, 14:20", "3 days ago", then the date
function ago(value) {
  const then = new Date(value);
  const ms = Date.now() - then;
  if (ms < HOUR) return `${Math.max(1, Math.round(ms / 60000))} min ago`;
  const today = new Date();
  if (then.toDateString() === today.toDateString()) return `${Math.round(ms / HOUR)} h ago`;
  const days = Math.round((new Date(today.toDateString()) - new Date(then.toDateString())) / (24 * HOUR));
  if (days === 1) return `Yesterday, ${then.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  if (days < 7) return `${days} days ago`;
  return formatDate(value);
}

// How long a message has waited: "3 h", "2 days"
function waited(value) {
  const hours = (Date.now() - new Date(value)) / HOUR;
  if (hours < 1) return "under an hour";
  if (hours < 24) return `${Math.round(hours)} h`;
  const days = Math.round(hours / 24);
  return days === 1 ? "1 day" : `${days} days`;
}

// FEEDBACK: the suggestions and complaints sent from the page at /#/feedback, in the dashboard's time and branch.
// Loads its own messages (core/feedback.js).
// Layout (an inbox): two tabs, Suggestions (most wanted first) and Complaints (worst first), with level filters
// beside them; under them the list of that kind on the left (search, open ones first, handled ones faded at the
// bottom) and the chosen message in full on the right, with how long it has waited, Mark handled and Next open.
// Keys: ↑ / ↓ move through the list, H marks the chosen message handled (or not).
// LIVE: no refresh button. New messages and ticks made on another screen show up by themselves (Realtime, plus
// a quiet check every 30 seconds and whenever the browser tab is shown again).
// branchName: a function from branch id to name when every branch is shown, else null.
export default function FeedbackTab({ range, branchId, branchName }) {
  const [state, setState] = useState({ loading: true, error: "", missing: false, rows: [] });
  const [only, setOnly] = useState("suggestion"); // the tab shown: "suggestion" | "complaint"
  const [level, setLevel] = useState({ suggestion: 0, complaint: 0 }); // the level filter of each tab (0 = all)
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState({ suggestion: null, complaint: null }); // the message open in each tab
  const [notice, setNotice] = useState("");
  const listRef = useRef(null);
  const paneRef = useRef(null);
  const saving = useRef(0); // ticks still being saved: a quiet reload then waits, so it can't undo them
  const request = useRef(0); // only the newest load may fill the list

  // quiet = a live update: the list stays as it is while loading, and a failed check changes nothing
  const load = useCallback(async (quiet = false) => {
    const id = ++request.current;
    if (!quiet) setState((s) => ({ ...s, loading: true, error: "" }));
    const { data, error } = await getFeedback(iso(range.from), iso(range.to), branchId);
    if (id !== request.current || (quiet && (error || saving.current))) return undefined;
    if (error) {
      const missing = isMissingSetup(error);
      if (!missing) console.error("BLEND: couldn't load feedback", error);
      return setState({ loading: false, error: missing ? "" : error.message, missing, rows: [] });
    }
    setState({ loading: false, error: "", missing: false, rows: data || [] });
  }, [range, branchId]);

  useEffect(() => {
    load();
    const quiet = () => !document.hidden && load(true);
    const timer = setInterval(quiet, POLL_MS);
    document.addEventListener("visibilitychange", quiet);
    const stop = onFeedbackChange(quiet);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", quiet);
      stop();
    };
  }, [load]);

  const rows = useMemo(() => state.rows.map((row) => ({ ...row, lv: levelOf(row) })), [state.rows]);

  async function toggle(row, handled) {
    const flip = (value) =>
      setState((s) => ({ ...s, rows: s.rows.map((r) => (r.id === row.id ? { ...r, handled: value } : r)) }));
    flip(handled);
    setNotice("");
    saving.current += 1;
    const { data, error } = await markHandled(row.id, handled);
    saving.current -= 1;
    if (error || !data?.length) {
      flip(!handled);
      setNotice(DASHBOARD.tickFailed);
    }
  }

  if (state.missing) {
    return (
      <p className="msg empty">
        {DASHBOARD.feedbackSetup}
      </p>
    );
  }
  if (state.error) {
    return (
      <p className="msg load-error">
        {DASHBOARD.feedbackFailed}{" "}
        <button className="lnk" onClick={() => load()}>
          TRY AGAIN
        </button>
      </p>
    );
  }
  if (state.loading && !state.rows.length) return <div className="fbl-loading sk" aria-label="Loading" />;

  const ofKind = (kind) => rows.filter((r) => r.kind === kind);
  const openOf = (list) => list.filter((r) => !r.handled);
  const lane = LANES.find((l) => l.kind === only);
  const mine = ofKind(only);
  const levels = FEEDBACK_LEVELS[only] || [];
  const lvFilter = level[only];
  const q = query.trim().toLowerCase();
  const shown = mine
    .filter((r) => (!lvFilter || r.lv === lvFilter) && (!q || r.message.toLowerCase().includes(q)))
    .sort(byUrgency);
  // the message open on the right: the one picked, else the first in the list
  const current = shown.find((r) => r.id === picked[only]) || shown[0] || null;
  const choose = (row, focus = false) => {
    setPicked((p) => ({ ...p, [only]: row.id }));
    if (focus) listRef.current?.querySelector(`[data-id="${row.id}"]`)?.focus();
    // on a narrow screen the message shows above the list: bring it into view
    if (!focus && window.matchMedia?.("(max-width: 900px)").matches) paneRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  const nextOpen = () => {
    const at = shown.indexOf(current);
    const after = [...shown.slice(at + 1), ...shown.slice(0, at)].find((r) => !r.handled);
    if (after) choose(after);
  };

  // ← / → between the two tabs
  const onTabKey = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = LANES[(LANES.findIndex((l) => l.kind === only) + step + LANES.length) % LANES.length];
    setOnly(next.kind);
    event.currentTarget.querySelector(`[data-kind="${next.kind}"]`)?.focus();
  };
  // ↑ / ↓ through the list, H = handled
  const onListKey = (event) => {
    if (!current) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      const next = shown[Math.min(shown.length - 1, Math.max(0, shown.indexOf(current) + step))];
      if (next) choose(next, true);
    } else if (event.key.toLowerCase() === "h" && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      toggle(current, !current.handled);
    }
  };

  const levelCount = (lv) => mine.filter((r) => r.lv === lv).length;
  const waiting = openOf(mine);

  return (
    <div className="fbl">
      <div className="fbl-bar">
        <div className="seg-group fbl-tabs" role="tablist" aria-label="Feedback" onKeyDown={onTabKey}>
          {LANES.map((l) => {
            const open = openOf(ofKind(l.kind)).length;
            return (
              <button
                key={l.kind}
                type="button"
                role="tab"
                data-kind={l.kind}
                className={`seg-btn fbl-tab ${l.kind}`}
                aria-selected={only === l.kind}
                aria-controls="fbl-panel"
                tabIndex={only === l.kind ? 0 : -1}
                onClick={() => setOnly(l.kind)}
              >
                <Icon name={l.icon} size={14} />
                {l.title} <small>{ofKind(l.kind).length}</small>
                {open > 0 && (
                  <span className="fbl-tab-open" title={`${open} not handled`}>
                    {open} open
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {mine.length > 0 && (
          <div className="fbl-chips" role="group" aria-label={`${lane.title} by level`}>
            {[[0, "All", mine.length], ...levels.map((name, i) => [i + 1, name, levelCount(i + 1)])].map(([lv, name, n]) => (
              <button
                key={lv}
                type="button"
                className={`fbl-chip lv${lv}`}
                aria-pressed={lvFilter === lv}
                onClick={() => setLevel((s) => ({ ...s, [only]: lv }))}
              >
                {name} <small>{n}</small>
              </button>
            ))}
          </div>
        )}
      </div>
      {notice && <p className="msg">{notice}</p>}

      <div className={`fbl-box ${only}`} id="fbl-panel" role="tabpanel" aria-label={lane.title}>
        <div className="fbl-side">
          <div className="fbl-side-head">
            <label className="fbl-search">
              <Icon name="search" size={14} />
              <span className="sr-only">Search {lane.title.toLowerCase()}</span>
              <input type="search" placeholder={`Search ${lane.title.toLowerCase()}…`} value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
            <span className="fbl-side-meta">
              {waiting.length} open · {lane.order}
            </span>
          </div>
          {shown.length === 0 ? (
            <p className="fbl-empty">{!mine.length ? lane.none : q ? "No message matches." : "None at this level."}</p>
          ) : (
            <ul className="fbl-list" ref={listRef} role="listbox" aria-label={lane.title} onKeyDown={onListKey}>
              {shown.map((row, index) => (
                <li
                  key={row.id}
                  data-id={row.id}
                  role="option"
                  aria-selected={row === current}
                  tabIndex={row === current ? 0 : -1}
                  className={`fbl-row lv${row.lv}${row.handled ? " handled" : ""}`}
                  style={{ "--d": `${Math.min(index, 12) * 0.03}s` }}
                  onClick={() => choose(row)}
                >
                  <span className="fbl-row-dot" aria-hidden="true" />
                  <div className="fbl-row-body">
                    <div className="fbl-row-head">
                      <b className="fbl-level">{row.level || "No level given"}</b>
                      <time dateTime={row.created_at} title={formatDate(row.created_at)}>
                        {ago(row.created_at)}
                      </time>
                    </div>
                    <span className="fbl-row-text" dir="auto">
                      {row.message}
                    </span>
                    {branchName && (
                      <span className="fbl-branch">
                        <Icon name="store" size={12} />
                        {branchName(row.branch_id)}
                      </span>
                    )}
                    {row.handled && <span className="sr-only">Handled</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="fbl-pane" ref={paneRef} aria-live="polite">
          {current ? (
            <article key={current.id} className={`fbl-read lv${current.lv}${current.handled ? " handled" : ""}`}>
              <div className="fbl-read-head">
                <Level lv={current.lv} />
                <b className="fbl-level">
                  {current.level || "No level given"} <span>{lane.one}</span>
                </b>
                {current.handled ? (
                  <span className="fbl-pill good">
                    <Icon name="check" size={12} />
                    Handled
                  </span>
                ) : (
                  <span className="fbl-pill">
                    <Icon name="clock" size={12} />
                    Waiting {waited(current.created_at)}
                  </span>
                )}
              </div>
              <p className="fbl-read-text" dir="auto">
                “{current.message}”
              </p>
              <div className="fbl-read-meta">
                {branchName && (
                  <span className="fbl-branch">
                    <Icon name="store" size={13} />
                    {branchName(current.branch_id)}
                  </span>
                )}
                <span>Received {received(current.created_at)}</span>
              </div>
              <div className="fbl-read-actions">
                {current.handled ? (
                  <button type="button" className="fbl-act ghost" onClick={() => toggle(current, false)}>
                    <Icon name="undo" size={15} />
                    Not handled
                  </button>
                ) : (
                  <button type="button" className="fbl-act" onClick={() => toggle(current, true)}>
                    <Icon name="check" size={15} />
                    Mark handled
                  </button>
                )}
                {shown.some((r) => !r.handled && r !== current) && (
                  <button type="button" className="fbl-act ghost" onClick={nextOpen}>
                    Next open
                    <Icon name="chevronRight" size={15} />
                  </button>
                )}
              </div>
              <span className="fbl-keys">↑ ↓ move between messages · H marks handled</span>
            </article>
          ) : (
            <div className="fbl-read-none">
              <Icon name={lane.icon} size={22} />
              <b>{mine.length ? "Nothing matches" : lane.none}</b>
              {mine.length > 0 && <span>Clear the search or pick another level.</span>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
