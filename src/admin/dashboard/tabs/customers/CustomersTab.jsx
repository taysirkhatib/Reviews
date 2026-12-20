import { useEffect, useMemo, useState } from "react";
import Icon from "../../../../ui/Icon";
import { onNewReview } from "../../../../core/reviews";
import { exportCustomersCsv } from "../../../exports/csv";
import { groupCustomers, matchesSearch } from "../../lib/customers";
import {
  addContact,
  loadContacts,
  peekContacts,
} from "../../lib/contactsCache";
import { shortAgo } from "../../lib/stats";
import { Bone } from "../../components/Skeleton";
import { DASHBOARD as DASHBOARD_ERRORS } from "../../../../errors";
import SendPanel from "./SendPanel";
import "./Customers.css";

const PAGE_ROWS = 100; // rows shown at first, and added by "Show more"
const FILTERS = [
  ["all", "All"],
  ["happy", "Happy"],
  ["unhappy", "Unhappy"],
];

const dateText = (iso) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const initialsOf = (name) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
const plural = (n, word) =>
  `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;

// CUSTOMERS (owners, admins, and branch managers, who get their own branch's customers): everyone who left a phone number when rating (with or without a name),
// one row per customer, kept as contacts for offers, news and new launches. All time (the time filter
// doesn't apply: a contact book keeps everyone); follows the branch picker. The list is kept in memory
// (lib/contactsCache.js), so the tab opens at once after the first visit; a skeleton shows the first time.
// Happy / Unhappy: by the customer's latest rating (lib/customers.js).
// EXPORT CSV downloads the list as filtered. SEND MESSAGE turns on round ticks on this same list: tick
// customers (or SELECT ALL), then CONTINUE opens the send view with them at the side, where the owner
// writes the message and sends it one by one on WhatsApp (SendPanel.jsx). The back button (CUSTOMERS)
// returns to the list; CHANGE comes back with the same customers ticked.
// branchId: one branch, or null for all; nameOf(id) → branch name; showBranch: add the BRANCH column.
export default function CustomersTab({ branchId, nameOf, showBranch }) {
  const [reviews, setReviews] = useState(() => peekContacts(branchId)); // null until loaded
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState(() => new Set());
  const [limit, setLimit] = useState(PAGE_ROWS);
  const [note, setNote] = useState("");
  const [view, setView] = useState("list"); // "list" | "send"
  const [chosen, setChosen] = useState(() => new Set()); // who the message goes to (keys), set by CONTINUE
  const [sent, setSent] = useState(() => new Set()); // customers WhatsApp was opened for (this visit)

  // SEND MESSAGE / CHANGE: tick customers on the list (the ones already chosen stay ticked)
  function startChoosing() {
    setSelected(new Set(chosen));
    setSelecting(true);
    setView("list");
  }

  // CONTINUE: the ticked customers get the message
  function continueToSend() {
    setChosen(new Set(selected));
    setSelecting(false);
    setView("send");
  }

  useEffect(() => {
    let live = true;
    setReviews(peekContacts(branchId)); // what is already here shows at once; the load below refreshes it
    setError(false);
    loadContacts(branchId).then(({ data, error: loadError }) => {
      if (!live) return;
      if (loadError) {
        console.error("BLEND: couldn't load customers", loadError);
        if (!peekContacts(branchId)) setError(true);
        return;
      }
      setReviews(data);
    });
    // a new rating with a phone number joins at once
    const stopNew = onNewReview((review) => {
      if (!review?.contact_phone || (branchId && review.branch_id !== branchId))
        return;
      addContact(review);
      setReviews((list) =>
        list && !list.some((r) => r.id === review.id)
          ? [review, ...list]
          : list,
      );
    });
    return () => {
      live = false;
      stopNew();
    };
  }, [branchId, attempt]);

  // a note ("Copied 12 numbers") fades after a few seconds
  useEffect(() => {
    if (!note) return undefined;
    const timer = setTimeout(() => setNote(""), 3500);
    return () => clearTimeout(timer);
  }, [note]);

  const customers = useMemo(
    () => (reviews ? groupCustomers(reviews) : []),
    [reviews],
  );
  const happyCount = useMemo(
    () => customers.filter((c) => c.happy).length,
    [customers],
  );
  const counts = {
    all: customers.length,
    happy: happyCount,
    unhappy: customers.length - happyCount,
  };
  const shown = useMemo(
    () =>
      customers.filter(
        (c) =>
          (filter === "all" || c.happy === (filter === "happy")) &&
          matchesSearch(c, search),
      ),
    [customers, filter, search],
  );
  const visible = shown.slice(0, limit);
  const picked = customers.filter((c) => selected.has(c.key));
  const chosenList = customers.filter((c) => chosen.has(c.key));
  const allShownPicked =
    shown.length > 0 && shown.every((c) => selected.has(c.key));
  const share = (n) => (counts.all ? Math.round((n / counts.all) * 100) : 0);

  function toggle(key) {
    setSelected((set) => {
      const next = new Set(set);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleAll() {
    setSelected((set) => {
      const next = new Set(set);
      shown.forEach((c) =>
        allShownPicked ? next.delete(c.key) : next.add(c.key),
      );
      return next;
    });
  }

  function stopSelecting() {
    setSelecting(false);
    setSelected(new Set());
  }

  function exportList(list, suffix) {
    exportCustomersCsv(list, suffix, showBranch ? nameOf : null);
    setNote(`Downloaded ${plural(list.length, "customer")} as a CSV file.`);
  }

  if (error) {
    return (
      <p className="msg load-error">
        {DASHBOARD_ERRORS.updateFailed}{" "}
        <button className="lnk" onClick={() => setAttempt((n) => n + 1)}>
          TRY AGAIN
        </button>
      </p>
    );
  }
  if (!reviews) return <CustomersSkeleton />;

  const filterSuffix = filter === "all" ? "" : filter;

  return (
    <div className={selecting ? "cu selecting" : "cu"}>
      <div className="cu-top">
        {view === "send" && (
          <button
            type="button"
            className="tbtn cu-back"
            onClick={() => setView("list")}
          >
            <Icon name="chevronLeft" size={15} /> CUSTOMERS
          </button>
        )}
        {customers.length > 0 && view === "list" && (
          <div className="cu-actions">
            {selecting ? (
              <span className="cu-choose-hint">
                <Icon name="chat" size={15} /> Tick who gets the message
              </span>
            ) : (
              <>
                <button
                  type="button"
                  className="tbtn primary-btn"
                  onClick={startChoosing}
                >
                  <Icon name="chat" size={15} /> SEND MESSAGE
                </button>
                <button
                  type="button"
                  className="tbtn"
                  onClick={() => exportList(shown, filterSuffix)}
                  disabled={!shown.length}
                >
                  <Icon name="download" size={15} /> EXPORT CSV
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {view === "send" && customers.length > 0 ? (
        chosenList.length === 0 ? (
          <div className="cu-empty panel">
            <span className="cu-stat-icon" aria-hidden="true">
              <Icon name="chat" size={22} />
            </span>
            <b>Who gets the message?</b>
            <p>Tick customers on the list, or send it to everyone.</p>
            <div className="cu-actions">
              <button
                type="button"
                className="tbtn primary-btn"
                onClick={startChoosing}
              >
                <Icon name="check" size={15} /> CHOOSE CUSTOMERS
              </button>
              <button
                type="button"
                className="tbtn"
                onClick={() => setChosen(new Set(customers.map((c) => c.key)))}
              >
                <Icon name="users" size={15} /> ALL{" "}
                {customers.length.toLocaleString()} CUSTOMERS
              </button>
            </div>
          </div>
        ) : (
          <SendPanel
            recipients={chosenList}
            onChange={startChoosing}
            sent={sent}
            onSent={(key) => setSent((set) => new Set(set).add(key))}
            onResetSent={() => setSent(new Set())}
            nameOf={nameOf}
          />
        )
      ) : (
        <>
          <div className="cu-stats">
            <div className="cu-stat">
              <span className="cu-stat-icon" aria-hidden="true">
                <Icon name="users" size={18} />
              </span>
              <div>
                <span className="cu-stat-label">Contacts</span>
                <b>{counts.all.toLocaleString()}</b>
              </div>
            </div>
            <div className="cu-stat happy">
              <span className="cu-stat-icon" aria-hidden="true">
                <Icon name="smile" size={18} />
              </span>
              <div>
                <span className="cu-stat-label">Happy customers</span>
                <b>{counts.happy.toLocaleString()}</b>
              </div>
              <span className="cu-share">{share(counts.happy)}%</span>
              <span className="cu-bar" aria-hidden="true">
                <i style={{ width: `${share(counts.happy)}%` }} />
              </span>
            </div>
            <div className="cu-stat unhappy">
              <span className="cu-stat-icon" aria-hidden="true">
                <Icon name="alert" size={18} />
              </span>
              <div>
                <span className="cu-stat-label">Unhappy customers</span>
                <b>{counts.unhappy.toLocaleString()}</b>
              </div>
              <span className="cu-share">{share(counts.unhappy)}%</span>
              <span className="cu-bar" aria-hidden="true">
                <i style={{ width: `${share(counts.unhappy)}%` }} />
              </span>
            </div>
          </div>

          {customers.length === 0 ? (
            <div className="cu-empty panel">
              <span className="cu-stat-icon" aria-hidden="true">
                <Icon name="users" size={22} />
              </span>
              <b>No customers yet</b>
              <p>
                They appear here when someone leaves a phone number while
                rating.
              </p>
            </div>
          ) : (
            <>
              <div className="cu-tools">
                <label className="rv-search">
                  <Icon name="search" size={15} />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setLimit(PAGE_ROWS);
                    }}
                    placeholder="Search name or phone"
                    aria-label="Search name or phone"
                  />
                </label>
                <div className="seg-group" role="group" aria-label="Customers">
                  {FILTERS.map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      className="seg-btn"
                      aria-pressed={filter === value}
                      onClick={() => {
                        setFilter(value);
                        setLimit(PAGE_ROWS);
                      }}
                    >
                      {label} <small>{counts[value].toLocaleString()}</small>
                    </button>
                  ))}
                </div>
              </div>

              {note && (
                <p className="cu-note" role="status">
                  {note}
                </p>
              )}

              {shown.length === 0 ? (
                <p className="msg empty">No customers match.</p>
              ) : (
                <div className="cu-table-box">
                  <table className="cu-table">
                    <thead>
                      <tr>
                        {selecting && (
                          <th scope="col" className="cu-check">
                            <label className="cu-tick">
                              <input
                                type="checkbox"
                                checked={allShownPicked}
                                onChange={toggleAll}
                                aria-label="Select every customer in the list"
                              />
                              <span aria-hidden="true">
                                <Icon name="check" size={12} />
                              </span>
                            </label>
                          </th>
                        )}
                        <th scope="col">CUSTOMER</th>
                        <th scope="col">VISITS</th>
                        <th scope="col">FIRST SEEN</th>
                        <th scope="col">LAST SEEN</th>
                        <th scope="col">AVERAGE</th>
                        <th scope="col">USUAL ORDER</th>
                        {showBranch && <th scope="col">BRANCH</th>}
                        <th scope="col">LAST RATING</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((c) => {
                        const on = selecting && selected.has(c.key);
                        return (
                          <tr
                            key={c.key}
                            className={on ? "on" : ""}
                            onClick={
                              selecting ? () => toggle(c.key) : undefined
                            }
                          >
                            {selecting && (
                              <td className="cu-check">
                                <label
                                  className="cu-tick"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <input
                                    type="checkbox"
                                    checked={on}
                                    onChange={() => toggle(c.key)}
                                    aria-label={`Select ${c.name || c.phone}`}
                                  />
                                  <span aria-hidden="true">
                                    <Icon name="check" size={12} />
                                  </span>
                                </label>
                              </td>
                            )}
                            <th scope="row">
                              <div className="cu-who">
                                <span
                                  className={`cu-avatar ${c.happy ? "happy" : "unhappy"}`}
                                  aria-hidden="true"
                                >
                                  {c.name ? (
                                    initialsOf(c.name)
                                  ) : (
                                    <Icon name="user" size={15} />
                                  )}
                                </span>
                                <div>
                                  <span
                                    className={
                                      c.name ? "cu-name" : "cu-name none"
                                    }
                                  >
                                    {c.name || "No name"}
                                  </span>
                                  <bdi className="cu-phone">{c.phone}</bdi>
                                </div>
                              </div>
                            </th>
                            <td>
                              <span className="cu-visits">{c.visits}</span>
                            </td>
                            <td className="cu-dim">{dateText(c.first)}</td>
                            <td>{shortAgo(c.last)}</td>
                            <td
                              className={`cu-avg ${c.average >= 4 ? "good" : c.average < 3 ? "bad" : ""}`}
                            >
                              {c.average.toFixed(1)}{" "}
                              <span aria-hidden="true">★</span>
                            </td>
                            <td className={c.usualOrder ? "" : "cu-dim"}>
                              {c.usualOrder || "–"}
                            </td>
                            {showBranch && (
                              <td className="cu-dim">
                                {c.branchId ? nameOf(c.branchId) : "–"}
                              </td>
                            )}
                            <td>
                              <span
                                className={
                                  c.happy ? "cu-mood happy" : "cu-mood unhappy"
                                }
                              >
                                {c.happy ? "Happy" : "Unhappy"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="cu-foot">
                <span>
                  Showing {visible.length.toLocaleString()} of{" "}
                  {shown.length.toLocaleString()}
                </span>
                {shown.length > visible.length && (
                  <button
                    type="button"
                    className="tbtn"
                    onClick={() => setLimit((n) => n + PAGE_ROWS)}
                  >
                    SHOW MORE
                  </button>
                )}
              </div>

              {selecting && (
                <div
                  className="cu-selbar"
                  role="region"
                  aria-label="Selected customers"
                >
                  <div className="cu-selbar-count">
                    <b>{picked.length.toLocaleString()}</b> selected
                    <button
                      type="button"
                      className="lnk"
                      onClick={toggleAll}
                      disabled={!shown.length}
                    >
                      {allShownPicked
                        ? "UNSELECT ALL"
                        : `SELECT ALL ${shown.length.toLocaleString()}`}
                    </button>
                  </div>
                  <div className="cu-selbar-actions">
                    <button
                      type="button"
                      className="tbtn"
                      onClick={stopSelecting}
                    >
                      CANCEL
                    </button>
                    <button
                      type="button"
                      className="tbtn primary-btn"
                      onClick={continueToSend}
                      disabled={!picked.length}
                    >
                      CONTINUE <Icon name="chevronRight" size={15} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

// The page's shape while the first load runs: the totals, the search row and table rows.
function CustomersSkeleton() {
  return (
    <div className="cu" role="status" aria-label="Loading customers">
      <div className="cu-top">
        <div className="cu-actions">
          <Bone w={96} h={40} r={999} />
          <Bone w={130} h={40} r={999} />
        </div>
      </div>
      <div className="cu-stats">
        {[0, 1, 2].map((i) => (
          <div className="cu-stat" key={i}>
            <Bone w={40} h={40} r={12} />
            <div>
              <Bone w={110} h={10} />
              <Bone w={60} h={26} style={{ marginTop: 10 }} />
            </div>
          </div>
        ))}
      </div>
      <div className="cu-tools">
        <Bone w={300} h={40} r={999} />
        <Bone w={240} h={38} r={999} />
      </div>
      <div className="cu-table-box cu-sk-rows">
        {Array.from({ length: 8 }, (_, row) => (
          <div className="cu-sk-row" key={row}>
            <Bone w={38} h={38} r={999} />
            <div>
              <Bone w={`${90 + ((row * 23) % 60)}px`} h={11} />
              <Bone w={84} h={9} style={{ marginTop: 7 }} />
            </div>
            <Bone w={28} h={11} />
            <Bone w={90} h={11} />
            <Bone w={70} h={11} />
            <Bone w={46} h={11} />
            <Bone w={64} h={22} r={999} />
          </div>
        ))}
      </div>
    </div>
  );
}
