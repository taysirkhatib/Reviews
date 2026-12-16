import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Icon from "../../../../ui/Icon";
import { formatDate } from "../../../../core/format";
import { getFeedback, markHandled, onFeedbackChange } from "../../../../core/feedback";
import { levelOf } from "../../../../core/pages";
import { DASHBOARD, isMissingSetup } from "../../../../errors";
import StatBoxes, { change, perDay } from "../../components/StatBoxes";
import { previousRange } from "../../lib/stats";
import "./Feedback.css";

const iso = (date) => (date ? date.toISOString() : null);
const HOUR = 3600000;
const POLL_MS = 30000; // a quiet check for new messages (a backup for Supabase Realtime); paused while hidden

// The two tabs: suggestions most wanted first, complaints worst first
const LANES = [
  { kind: "suggestion", title: "Suggestions", icon: "sparkle", order: "most wanted first", none: "No suggestions in this period." },
  { kind: "complaint", title: "Complaints", icon: "alert", order: "worst first", none: "No complaints in this period." },
];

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
// Layout: four boxes on top (MESSAGES, SUGGESTIONS, COMPLAINTS, NOT HANDLED; the middle two open their tab),
// a red strip while "Serious" complaints are open, then two tabs, Suggestions (most wanted first) and Complaints
// (worst first), showing all of one kind at full width. Handled messages hide until "Show handled" is on.
// LIVE: no refresh button. New messages and ticks made on another screen show up by themselves (Realtime, plus
// a quiet check every 30 seconds and whenever the browser tab is shown again).
// branchName: a function from branch id to name when every branch is shown, else null.
// compare: "vs the 30 days before" (empty for All time), for the MESSAGES box.
export default function FeedbackTab({ range, branchId, branchName, compare = "" }) {
  const [state, setState] = useState({ loading: true, error: "", missing: false, rows: [] });
  const [before, setBefore] = useState({ key: "", count: null }); // how many in the period before
  const [only, setOnly] = useState("suggestion"); // the tab shown: "suggestion" | "complaint"
  const [showHandled, setShowHandled] = useState({ complaint: false, suggestion: false });
  const [notice, setNotice] = useState("");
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

  // the period before, for "▲ 4 vs the 30 days before"
  const prev = useMemo(() => previousRange(range), [range]);
  const prevKey = prev ? `${iso(prev.from)}|${iso(prev.to)}|${branchId || ""}` : "";
  useEffect(() => {
    if (!prev) return undefined;
    let active = true;
    getFeedback(iso(prev.from), iso(prev.to), branchId).then(({ data, error }) => {
      if (active) setBefore({ key: prevKey, count: error ? null : (data || []).length });
    });
    return () => {
      active = false;
    };
  }, [prevKey]); // eslint-disable-line react-hooks/exhaustive-deps -- the key changes exactly when the period does
  const beforeCount = prev && before.key === prevKey ? before.count : null;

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
  const complaints = ofKind("complaint");
  const suggestions = ofKind("suggestion");
  const open = openOf(rows);
  const urgent = openOf(complaints).filter((r) => r.lv === 3);
  const wanted = openOf(suggestions).filter((r) => r.lv === 3).length;
  const oldest = open.reduce((a, r) => (!a || new Date(r.created_at) < new Date(a.created_at) ? r : a), null);
  const pick = (kind) => setOnly(kind);

  const boxes = [
    {
      key: "messages",
      label: "MESSAGES",
      icon: "comments",
      value: rows.length,
      picture: { spark: perDay(rows) },
      ...(change(rows.length, beforeCount, compare) || { note: "in this period" }),
    },
    {
      key: "suggestions",
      label: "SUGGESTIONS",
      icon: "sparkle",
      tone: "gold",
      value: suggestions.length,
      picture: { bar: suggestions.length ? openOf(suggestions).length / suggestions.length : 0 },
      note: openOf(suggestions).length
        ? `${openOf(suggestions).length} not handled${wanted ? ` · ${wanted} "Please do it!"` : ""}`
        : suggestions.length
          ? "All handled"
          : "None yet",
      noteTone: suggestions.length && !openOf(suggestions).length ? "up" : undefined,
      onClick: () => pick("suggestion"),
      active: only === "suggestion",
    },
    {
      key: "complaints",
      label: "COMPLAINTS",
      icon: "alert",
      tone: "red",
      value: complaints.length,
      picture: { bar: complaints.length ? openOf(complaints).length / complaints.length : 0 },
      note: urgent.length
        ? `${urgent.length} serious, not handled`
        : openOf(complaints).length
          ? `${openOf(complaints).length} not handled`
          : complaints.length
            ? "All handled"
            : "None. Nice!",
      noteTone: urgent.length ? "red" : openOf(complaints).length ? undefined : "up",
      onClick: () => pick("complaint"),
      active: only === "complaint",
    },
    {
      key: "open",
      label: "NOT HANDLED",
      icon: "clock",
      value: open.length,
      unit: rows.length ? `of ${rows.length}` : undefined,
      picture: { ring: rows.length ? open.length / rows.length : 0 },
      note: oldest ? `Oldest waiting ${waited(oldest.created_at)}` : "All caught up",
      noteTone: oldest ? undefined : "up",
    },
  ];

  const lanes = LANES.filter((lane) => lane.kind === only);
  // ← / → between the two tabs
  const onTabKey = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = LANES[(LANES.findIndex((lane) => lane.kind === only) + step + LANES.length) % LANES.length];
    setOnly(next.kind);
    event.currentTarget.querySelector(`[data-kind="${next.kind}"]`)?.focus();
  };
  const snippet = (text) => (text.length > 60 ? `${text.slice(0, 58).trimEnd()}…` : text);

  return (
    <div className="fbl">
      <StatBoxes label="Feedback in numbers" boxes={boxes} />

      {urgent.length > 0 && (
        <section className="fbl-urgent" aria-label="Serious complaints">
          <span className="fbl-urgent-mark" aria-hidden="true">
            !
          </span>
          <div className="fbl-urgent-text">
            <b>
              {urgent.length === 1 ? "1 serious complaint needs you" : `${urgent.length} serious complaints need you`}
            </b>
            <span>
              {urgent.slice(0, 3).map((r) => (
                <bdi key={r.id}>
                  {branchName ? `${branchName(r.branch_id)}: ` : ""}
                  {snippet(r.message)}
                </bdi>
              ))}
              {urgent.length > 3 && <bdi>+{urgent.length - 3} more</bdi>}
            </span>
          </div>
          {only !== "complaint" ? (
            <button type="button" className="fbl-urgent-btn" onClick={() => setOnly("complaint")}>
              SEE THEM
            </button>
          ) : (
            <small>They stay here until marked handled</small>
          )}
        </section>
      )}

      <div className="seg-group fbl-tabs" role="tablist" aria-label="Feedback" onKeyDown={onTabKey}>
        {LANES.map((lane) => {
          const mine = ofKind(lane.kind);
          const waiting = openOf(mine).length;
          return (
            <button
              key={lane.kind}
              type="button"
              role="tab"
              data-kind={lane.kind}
              className={`seg-btn fbl-tab ${lane.kind}`}
              aria-selected={only === lane.kind}
              aria-controls="fbl-panel"
              tabIndex={only === lane.kind ? 0 : -1}
              onClick={() => setOnly(lane.kind)}
            >
              <Icon name={lane.icon} size={14} />
              {lane.title} <small>{mine.length}</small>
              {waiting > 0 && (
                <span className="fbl-tab-open" title={`${waiting} not handled`}>
                  {waiting} open
                </span>
              )}
            </button>
          );
        })}
      </div>
      {notice && <p className="msg">{notice}</p>}

      <div className="fbl-lanes one" id="fbl-panel" role="tabpanel">
        {lanes.map((lane) => {
          const mine = ofKind(lane.kind);
          const handled = mine.length - openOf(mine).length;
          const all = showHandled[lane.kind];
          const shown = mine
            .filter((r) => all || !r.handled)
            .sort(
              (a, b) =>
                Number(a.handled) - Number(b.handled) || b.lv - a.lv || new Date(b.created_at) - new Date(a.created_at)
            );
          return (
            <section key={lane.kind} className={`fbl-lane ${lane.kind}`} aria-label={lane.title}>
              <div className="fbl-lane-head">
                <span className="fbl-lane-dot" aria-hidden="true" />
                <h2>{lane.title}</h2>
                <span className="fbl-lane-meta">
                  {openOf(mine).length} open · {lane.order}
                </span>
                {handled > 0 && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={all}
                    className="fbl-switch"
                    onClick={() => setShowHandled((s) => ({ ...s, [lane.kind]: !s[lane.kind] }))}
                  >
                    <span className="fbl-track" aria-hidden="true">
                      <i />
                    </span>
                    Show handled <small>{handled}</small>
                  </button>
                )}
              </div>
              {shown.length === 0 ? (
                <p className="fbl-empty">{mine.length ? "All handled. Nice work." : lane.none}</p>
              ) : (
                <ul className="fbl-list">
                  {shown.map((row, index) => (
                    <li
                      key={row.id}
                      className={`fbl-card lv${row.lv}${row.handled ? " handled" : ""}`}
                      style={{ "--d": `${Math.min(index, 12) * 0.04}s` }}
                    >
                      <span className="fbl-card-bar" aria-hidden="true" />
                      <div className="fbl-card-body">
                        <div className="fbl-card-head">
                          <span className="fbl-dots" aria-hidden="true">
                            {[1, 2, 3].map((i) => (
                              <i key={i} className={i <= row.lv ? "on" : undefined} />
                            ))}
                          </span>
                          <b className="fbl-level">{row.level || "No level given"}</b>
                          <span className="fbl-when">
                            {branchName && `${branchName(row.branch_id)} · `}
                            <time dateTime={row.created_at} title={formatDate(row.created_at)}>
                              {ago(row.created_at)}
                            </time>
                          </span>
                        </div>
                        <p className="fbl-text" dir="auto">
                          {row.message}
                        </p>
                        <button
                          type="button"
                          className="fbl-done"
                          aria-pressed={row.handled}
                          onClick={() => toggle(row, !row.handled)}
                        >
                          <span className="fbl-tick" aria-hidden="true">
                            {row.handled && <Icon name="check" size={11} />}
                          </span>
                          {row.handled ? "Handled" : "Mark handled"}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
