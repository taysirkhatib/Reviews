import { useCallback, useMemo, useState } from "react";
import Icon from "../../../../ui/Icon";
import { LOW_RATING_MAX } from "../../../../config/settings";
import { QUESTIONS, reasonsText } from "../../../../core/questions";
import { initialsOf } from "../../components/FollowUpCard";
import useMedia from "../../hooks/useMedia";
import { useBranchLabel } from "../../lib/branchLabel";
import FollowUpDetails, { servicesLowestFirst } from "./FollowUpDetails";
import FollowUpPanel from "./FollowUpPanel";
import "./FollowUp.css";

const VIEWS = [
  ["todo", "To call"],
  ["done", "Contacted"],
  ["all", "All"],
];
const R = 40; // the called-back ring
const RING = 2 * Math.PI * R;

const newestFirst = (a, b) => new Date(b.created_at) - new Date(a.created_at);

// "TODAY", "YESTERDAY · SUN, DEC 6", "SAT, DEC 5"
function dayLabel(iso) {
  const date = new Date(iso);
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const back = Math.round((today - day) / 864e5);
  const text = date
    .toLocaleDateString([], { weekday: "short", month: "short", day: "numeric", year: date.getFullYear() === today.getFullYear() ? undefined : "numeric" })
    .toUpperCase();
  if (back === 0) return "TODAY";
  if (back === 1) return `YESTERDAY · ${text}`;
  return text;
}

// the side panel shown or hidden (its hide button / SHOW DETAILS), remembered on this device
const PANEL_KEY = "blend_followup_panel";

const timeOf = (iso) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// FOLLOW-UP: customers who rated any service low. A ring of how many were called back; To call / Contacted
// / All and "Has a phone number"; one short row each, grouped by day in a box that scrolls on its own (the
// day names stay pinned and fold); a tick on each row; the picked customer in a side panel (a popup on
// phones) with CALL / WHATSAPP.
export default function FollowUpTab({ followUp, onToggle }) {
  const branchOf = useBranchLabel();
  const wide = useMedia("(min-width: 1001px)");
  const [view, setView] = useState("todo");
  const [phoneOnly, setPhoneOnly] = useState(false);
  const [folded, setFolded] = useState({});
  const [openId, setOpenId] = useState(null);
  const [popupId, setPopupId] = useState(null); // phones, or the side panel hidden: the details popup
  const [panelHidden, setPanelHidden] = useState(() => {
    try {
      return localStorage.getItem(PANEL_KEY) === "hidden";
    } catch {
      return false;
    }
  });
  const showPanel = (show) => {
    setPanelHidden(!show);
    try {
      localStorage.setItem(PANEL_KEY, show ? "shown" : "hidden");
    } catch {
      /* storage blocked: the choice just won't be remembered */
    }
  };
  const closePopup = useCallback(() => setPopupId(null), []);

  const done = followUp.filter((r) => r.contacted).length;
  const pending = followUp.length - done;
  const visible = useMemo(
    () =>
      followUp
        .filter((r) => (view === "all" || (view === "done") === Boolean(r.contacted)) && (!phoneOnly || r.contact_phone))
        .sort(newestFirst),
    [followUp, view, phoneOnly]
  );
  const groups = useMemo(() => {
    const list = [];
    visible.forEach((review) => {
      const label = dayLabel(review.created_at);
      if (!list.length || list[list.length - 1].label !== label) list.push({ label, rows: [] });
      list[list.length - 1].rows.push(review);
    });
    return list;
  }, [visible]);
  const anyOpen = groups.some((g) => !folded[g.label]);

  // the service most often rated low, for the note
  const worst = QUESTIONS.map((q) => ({ q, n: followUp.filter((r) => r[q.key] && r[q.key] <= LOW_RATING_MAX).length }))
    .sort((a, b) => b.n - a.n)[0];

  // the side panel shows the picked customer, else the first one in the list
  const open = followUp.find((r) => r.id === openId) || visible[0] || null;
  const popup = followUp.find((r) => r.id === popupId);
  const side = wide && !panelHidden; // the side panel shows
  const pick = (review) => (side ? setOpenId(review.id) : setPopupId(review.id));
  const frac = followUp.length ? done / followUp.length : 0;

  return (
    <div className="fu-tab">
      <div className="fu-top">
        <div className="panel fu-ring-card">
          <svg width="96" height="96" viewBox="0 0 96 96" role="img" aria-label={`${done} of ${followUp.length} customers called back`}>
            <circle cx="48" cy="48" r={R} className="fu-ring-track" />
            <circle cx="48" cy="48" r={R} className="fu-ring" strokeDasharray={`${(RING * frac).toFixed(1)} ${RING.toFixed(1)}`} transform="rotate(-90 48 48)" />
            <text x="48" y="54" textAnchor="middle" className="fu-ring-text">
              {Math.round(frac * 100)}%
            </text>
          </svg>
          <div className="fu-ring-words">
            <span>CALLED BACK</span>
            <b>
              {done} <small>of {followUp.length}</small>
            </b>
            <small>{pending ? `${pending} still to call` : followUp.length ? "Everyone contacted" : "No low ratings"}</small>
          </div>
        </div>
        <div className="panel fu-controls">
          <div className="fu-control-row">
            <div className="seg-group" role="tablist" aria-label="Show">
              {VIEWS.map(([id, label]) => (
                <button key={id} type="button" role="tab" className="seg-btn" aria-selected={view === id} onClick={() => setView(id)}>
                  {label} <small>{id === "todo" ? pending : id === "done" ? done : followUp.length}</small>
                </button>
              ))}
            </div>
            <button type="button" role="switch" aria-checked={phoneOnly} className="tbtn rv-switch" onClick={() => setPhoneOnly((v) => !v)}>
              <span className="tog" aria-hidden="true">
                <i />
              </span>
              Has a phone number
            </button>
          </div>
          <p className="fu-note">
            Any service rated {LOW_RATING_MAX} ★ or less. The weakest service is first on each row.
            {worst && worst.n > 0 && (
              <>
                {" "}
                <b>{worst.q.short || worst.q.label}</b> has the most low ratings this period.
              </>
            )}{" "}
            Tick ✓ on a row to mark someone contacted.
          </p>
        </div>
      </div>

      <div className={side ? "fu-main" : "fu-main wide-list"}>
        <section className="fu-list">
          <div className="fu-list-head">
            <span>
              <b>{VIEWS.find(([id]) => id === view)[1]}</b> <span className="muted">· {visible.length} {visible.length === 1 ? "person" : "people"}</span>
            </span>
            {wide && panelHidden && (
              <button type="button" className="tbtn fu-fold-all fu-show-panel" onClick={() => showPanel(true)}>
                <Icon name="sidebarClose" size={13} />
                SHOW DETAILS
              </button>
            )}
            {groups.length > 1 && (
              <button
                type="button"
                className="tbtn fu-fold-all"
                onClick={() => setFolded(Object.fromEntries(groups.map((g) => [g.label, anyOpen])))}
              >
                {anyOpen ? "FOLD ALL DAYS" : "OPEN ALL DAYS"}
              </button>
            )}
          </div>
          {visible.length > 0 && (
            <div className="fu-cols" aria-hidden="true">
              <span />
              <span>NAME</span>
              <span>PHONE</span>
              <span>LOW FIRST</span>
              <span>COMMENT</span>
              <span>TIME{branchOf ? " · BRANCH" : ""}</span>
              <span>DONE</span>
            </div>
          )}
          <div className="fu-scroll">
            {groups.map((group) => {
              const isOpen = !folded[group.label];
              return (
                <div key={group.label} className="fu-group">
                  <button
                    type="button"
                    className="fu-day"
                    aria-expanded={isOpen}
                    onClick={() => setFolded((f) => ({ ...f, [group.label]: isOpen }))}
                  >
                    <Icon name={isOpen ? "chevronDown" : "chevronRight"} size={12} />
                    {group.label}
                    <span className="fu-day-count">{group.rows.length}</span>
                    <span className="fu-day-line" />
                  </button>
                  {isOpen &&
                    group.rows.map((review) => {
                      const isDone = Boolean(review.contacted);
                      const selected = side && open && open.id === review.id;
                      return (
                        <div key={review.id} className={["fu-row", isDone && view !== "done" && "dim", selected && "sel"].filter(Boolean).join(" ")}>
                          <button type="button" className="fu-row-open" aria-pressed={selected || undefined} onClick={() => pick(review)}>
                            <span className={isDone ? "avatar small done" : "avatar small"} aria-hidden="true">
                              {initialsOf(review.contact_name)}
                            </span>
                            <span className="fu-name">{review.contact_name || "Customer"}</span>
                            <span className={review.contact_phone ? "fu-tel" : "fu-tel none"}>{review.contact_phone || "No number"}</span>
                            <span className="fu-chips">
                              {servicesLowestFirst(review).map(({ question, value }) => (
                                <span key={question.key} className={`rv-chip ${value >= 4 ? "happy" : value === 3 ? "okay" : "unhappy"}`}>
                                  {question.short || question.label} <b>{value}</b>
                                </span>
                              ))}
                            </span>
                            <span className={review.comment || reasonsText(review) ? "fu-cmt" : "fu-cmt none"} dir="auto">
                              {reasonsText(review) && <em className="fu-why-tag">{reasonsText(review)}</em>}
                              {review.comment || (reasonsText(review) ? "" : "No comment")}
                            </span>
                            <span className="fu-when">
                              {timeOf(review.created_at)}
                              {branchOf && ` · ${branchOf(review.branch_id)}`}
                            </span>
                          </button>
                          <button
                            type="button"
                            className={isDone ? "tick on" : "tick"}
                            aria-pressed={isDone}
                            aria-label={isDone ? `${review.contact_name || "Customer"}: contacted. Undo` : `Mark ${review.contact_name || "this customer"} as contacted`}
                            title={isDone ? "Contacted · click to undo" : "Mark as contacted"}
                            onClick={() => onToggle(review, !isDone)}
                          >
                            {isDone && <Icon name="check" size={14} />}
                          </button>
                        </div>
                      );
                    })}
                </div>
              );
            })}
            {visible.length === 0 && (
              <p className="fu-none">
                {followUp.length === 0
                  ? "No customers to follow up in this period."
                  : view === "todo"
                    ? "Nobody left to call. Nice work."
                    : "Nobody here."}
              </p>
            )}
          </div>
        </section>
        {side && <FollowUpPanel review={open} onToggle={onToggle} onHide={() => showPanel(false)} />}
      </div>
      {popup && !side && <FollowUpDetails review={popup} onToggle={onToggle} onClose={closePopup} />}
    </div>
  );
}
