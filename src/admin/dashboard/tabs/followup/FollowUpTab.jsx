import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Icon from "../../../../ui/Icon";
import { LOW_RATING_MAX } from "../../../../config/settings";
import { QUESTIONS, reasonsText } from "../../../../core/questions";
import { initialsOf } from "../../components/FollowUpCard";
import DashboardSkeleton, { Bone } from "../../components/Skeleton";
import useDelayed from "../../hooks/useDelayed";
import useMedia from "../../hooks/useMedia";
import { useBranchLabel } from "../../lib/branchLabel";
import { findKept, prefetch, useQuery } from "../../lib/queryCache";
import { dayRows, followUpTotals } from "../../lib/listQueries";
import { DASHBOARD } from "../../../../errors";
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
const DAY_ROWS = 200; // people loaded at a time in one day (SHOW MORE for the rest)

// "TODAY", "YESTERDAY · SUN, DEC 6", "SAT, DEC 5"
function dayLabel(date) {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const back = Math.round((today - day) / 864e5);
  const text = day
    .toLocaleDateString([], { weekday: "short", month: "short", day: "numeric", year: day.getFullYear() === today.getFullYear() ? undefined : "numeric" })
    .toUpperCase();
  if (back === 0) return "TODAY";
  if (back === 1) return `YESTERDAY · ${text}`;
  return text;
}

// the side panel shown or hidden (its hide button / SHOW DETAILS), remembered on this device
const PANEL_KEY = "blend_followup_panel";

const timeOf = (iso) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// The list's filters as the database takes them: To call / Contacted / All, and "Has a phone number".
const filtersOf = (view = "todo", phoneOnly = false) => ({
  ...(view !== "all" && { contacted: view === "done" }),
  ...(phoneOnly && { phone: true }),
});
const rowFiltersOf = (filters) => ({ low: true, ...filters });

// The dashboard warms up Follow-up's first look (To call, the newest day) once Overview is on screen.
export function prefetchFollowUp(range, branchId) {
  const filters = filtersOf();
  const totals = followUpTotals(range, branchId, filters);
  prefetch(totals.key, totals.fetch).then((result) => {
    const first = result?.data?.days?.find((d) => d.n > 0);
    if (!first) return;
    const rows = dayRows(first.day, range, branchId, rowFiltersOf(filters), 0, Math.min(first.n, DAY_ROWS));
    prefetch(rows.key, rows.fetch);
  });
}

// FOLLOW-UP: customers who rated any service low. A ring of how many were called back; To call / Contacted
// / All and "Has a phone number"; one short row each, grouped by day in a box that scrolls on its own (the
// day names stay pinned and fold); a tick on each row; the picked customer in a side panel (a popup on
// phones) with CALL / WHATSAPP. The database counts and filters (supabase/dashboard.sql); each day's people load
// when that day comes into view, so a long period never builds thousands of rows. range / branchId: what the
// dashboard shows; onToggle(review, contacted): the tick (saved by the dashboard, shown at once everywhere).
export default function FollowUpTab({ range, branchId = null, onToggle }) {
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
  const scrollBox = useRef(null);

  const filters = useMemo(() => filtersOf(view, phoneOnly), [view, phoneOnly]);
  const rowFilters = useMemo(() => rowFiltersOf(filters), [filters]);
  const totalsQuery = followUpTotals(range, branchId, filters);
  const totals = useQuery(totalsQuery.key, totalsQuery.fetch);
  const sum = totals.data;
  const days = useMemo(() => (sum ? sum.days.filter((d) => d.n > 0) : []), [sum]);
  const showSkeleton = useDelayed(!sum && !totals.error);

  // the newest open day's people: the side panel shows the first of them until someone is picked
  const firstDay = days.find((d) => !folded[d.day]);
  const firstQuery = firstDay ? dayRows(firstDay.day, range, branchId, rowFilters, 0, Math.min(firstDay.n, DAY_ROWS)) : { key: null };
  const firstRows = useQuery(totals.previous ? null : firstQuery.key, firstQuery.fetch);
  const inView = (review) => (view === "all" || (view === "done") === Boolean(review.contacted)) && (!phoneOnly || review.contact_phone);

  // a new period, branch or filter: back to the first look
  useEffect(() => {
    setFolded({});
  }, [range, branchId, view, phoneOnly]);

  if (!sum) {
    if (totals.error) {
      return (
        <div className="load-failed">
          <p className="msg">{DASHBOARD.loadFailed}</p>
          <button className="tbtn" onClick={totals.reload}>TRY AGAIN</button>
        </div>
      );
    }
    return showSkeleton ? <DashboardSkeleton view="followup" /> : null;
  }

  const total = sum.all;
  const done = sum.done;
  const pending = total - done;
  const listed = days.reduce((n, d) => n + d.n, 0);
  const anyOpen = days.some((d) => !folded[d.day]);

  // the service most often rated low, for the note
  const worst = QUESTIONS.map((q) => ({ q, n: sum.q?.[q.key] || 0 })).sort((a, b) => b.n - a.n)[0];

  // the side panel shows the picked customer, else the first one in the list
  const picked = openId ? findKept((r) => r.id === openId) : null;
  const open = picked || (firstRows.data || []).find(inView) || null;
  const popup = popupId ? findKept((r) => r.id === popupId) : null;
  const side = wide && !panelHidden; // the side panel shows
  const pick = (review) => (side ? setOpenId(review.id) : setPopupId(review.id));
  const frac = total ? done / total : 0;

  return (
    <div className="fu-tab">
      <div className="fu-top">
        <div className="panel fu-ring-card">
          <svg width="96" height="96" viewBox="0 0 96 96" role="img" aria-label={`${done} of ${total} customers called back`}>
            <circle cx="48" cy="48" r={R} className="fu-ring-track" />
            <circle cx="48" cy="48" r={R} className="fu-ring" strokeDasharray={`${(RING * frac).toFixed(1)} ${RING.toFixed(1)}`} transform="rotate(-90 48 48)" />
            <text x="48" y="54" textAnchor="middle" className="fu-ring-text">
              {Math.round(frac * 100)}%
            </text>
          </svg>
          <div className="fu-ring-words">
            <span>CALLED BACK</span>
            <b>
              {done} <small>of {total}</small>
            </b>
            <small>{pending ? `${pending} still to call` : total ? "Everyone contacted" : "No low ratings"}</small>
          </div>
        </div>
        <div className="panel fu-controls">
          <div className="fu-control-row">
            <div className="seg-group" role="tablist" aria-label="Show">
              {VIEWS.map(([id, label]) => (
                <button key={id} type="button" role="tab" className="seg-btn" aria-selected={view === id} onClick={() => setView(id)}>
                  {label} <small>{id === "todo" ? pending : id === "done" ? done : total}</small>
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
        <section className={totals.previous ? "fu-list stale" : "fu-list"} aria-busy={totals.previous}>
          <div className="fu-list-head">
            <span>
              <b>{VIEWS.find(([id]) => id === view)[1]}</b> <span className="muted">· {listed} {listed === 1 ? "person" : "people"}</span>
            </span>
            {wide && panelHidden && (
              <button type="button" className="tbtn fu-fold-all fu-show-panel" onClick={() => showPanel(true)}>
                <Icon name="sidebarClose" size={13} />
                SHOW DETAILS
              </button>
            )}
            {days.length > 1 && (
              <button
                type="button"
                className="tbtn fu-fold-all"
                onClick={() => setFolded(Object.fromEntries(days.map((d) => [d.day, anyOpen])))}
              >
                {anyOpen ? "FOLD ALL DAYS" : "OPEN ALL DAYS"}
              </button>
            )}
          </div>
          {listed > 0 && (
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
          <div className="fu-scroll" ref={scrollBox}>
            {days.map((day) => {
              const isOpen = !folded[day.day];
              return (
                <div key={day.day} className="fu-group">
                  <button
                    type="button"
                    className="fu-day"
                    aria-expanded={isOpen}
                    onClick={() => setFolded((f) => ({ ...f, [day.day]: isOpen }))}
                  >
                    <Icon name={isOpen ? "chevronDown" : "chevronRight"} size={12} />
                    {dayLabel(`${day.day}T00:00:00`)}
                    <span className="fu-day-count">{day.n}</span>
                    <span className="fu-day-line" />
                  </button>
                  {isOpen && !totals.previous && (
                    <DayPeople
                      day={day}
                      range={range}
                      branchId={branchId}
                      filters={rowFilters}
                      scrollBox={scrollBox}
                      inView={inView}
                      dimDone={view !== "done"}
                      selectedId={side && open ? open.id : null}
                      onPick={pick}
                      onToggle={onToggle}
                      branchOf={branchOf}
                    />
                  )}
                </div>
              );
            })}
            {listed === 0 && (
              <p className="fu-none">
                {total === 0 ? "No customers to follow up in this period." : view === "todo" ? "Nobody left to call. Nice work." : "Nobody here."}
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

// ONE DAY'S PEOPLE: loaded once the day comes near the visible part of the list (until then a few placeholder
// rows hold its place), DAY_ROWS at a time.
function DayPeople({ day, range, branchId, filters, scrollBox, inView, dimDone, selectedId, onPick, onToggle, branchOf }) {
  const [near, setNear] = useState(false);
  const [take, setTake] = useState(DAY_ROWS);
  const holder = useRef(null);
  useEffect(() => {
    if (near || !holder.current) return undefined;
    if (!("IntersectionObserver" in window)) {
      setNear(true);
      return undefined;
    }
    const watcher = new IntersectionObserver((seen) => seen.some((s) => s.isIntersecting) && setNear(true), {
      root: scrollBox.current,
      rootMargin: "400px 0px",
    });
    watcher.observe(holder.current);
    return () => watcher.disconnect();
  }, [near, scrollBox]);

  const query = near ? dayRows(day.day, range, branchId, filters, 0, Math.min(day.n, take)) : { key: null };
  const people = useQuery(query.key, query.fetch);
  const list = people.data ? people.data.filter(inView) : null; // (the first ones stay while SHOW MORE loads)

  if (!list) {
    return (
      <div ref={holder} aria-hidden="true">
        {Array.from({ length: Math.min(day.n, 4) }, (_, i) => (
          <div key={i} className="fu-row">
            <span className="fu-row-open">
              <Bone w={26} h={26} r={999} />
              <Bone w={80} h={10} />
              <Bone w={90} h={10} />
              <Bone w={110} h={10} />
              <Bone w="70%" h={10} />
              <Bone w={50} h={10} />
            </span>
          </div>
        ))}
      </div>
    );
  }
  return (
    <>
      {list.map((review) => {
        const isDone = Boolean(review.contacted);
        const selected = selectedId === review.id;
        return (
          <div key={review.id} className={["fu-row", isDone && dimDone && "dim", selected && "sel"].filter(Boolean).join(" ")}>
            <button type="button" className="fu-row-open" aria-pressed={selected || undefined} onClick={() => onPick(review)}>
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
      {day.n > take && people.data?.length >= take && (
        <button type="button" className="tbtn fu-fold-all" onClick={() => setTake((n) => n + DAY_ROWS)}>
          SHOW MORE
        </button>
      )}
    </>
  );
}
