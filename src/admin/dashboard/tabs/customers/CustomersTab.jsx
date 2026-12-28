import { useCallback, useEffect, useState } from "react";
import Icon from "../../../../ui/Icon";
import { getCustomers } from "../../../../core/reviews";
import { fetchCustomersSettings } from "../../../../core/siteSettings";
import { exportCustomersCsv } from "../../../exports/csv";
import useDebounced from "../../hooks/useDebounced";
import { load, useQuery } from "../../lib/queryCache";
import { shortAgo } from "../../lib/stats";
import { Bone } from "../../components/Skeleton";
import { DASHBOARD as DASHBOARD_ERRORS } from "../../../../errors";
import TimeFilter from "../../components/TimeFilter";
import { timeRange } from "../../lib/timeFilter";
import SendPanel from "./SendPanel";
import CustomerHistory from "./CustomerHistory";
import "./Customers.css";

const PAGE_ROWS = 100; // rows shown at first, and added by "Show more"

// LAST VISIT: customers who rated in a time (the dashboard's time picker: Today, Last 7 days…, a day, a range),
// or All time. As { since, until } ISO times for the database, and as text for the kept lists' keys.
const ANY_TIME = { preset: "all", from: "", to: "" };
function visitRange(visit) {
  const { from, to } = timeRange(visit);
  return { since: from ? from.toISOString() : null, until: to ? to.toISOString() : null };
}
const visitKey = (visit) => `${visit.preset}:${visit.from}:${visit.to}`;
// for the CSV file's name: "last-7-days", "today", "2026-12-01-to-2026-12-07", or "" for All time
function visitSuffix(visit) {
  if (visit.preset === "all") return "";
  if (visit.preset === "day" || visit.preset === "range") return [visit.from, visit.to].filter(Boolean).join("-to-");
  return /^\d+$/.test(visit.preset) ? `last-${visit.preset}-days` : visit.preset;
}

// One page of customers (kept on its own, so SHOW MORE only asks for the next one), and every page shown so far
// as one list: { counts, n, rows }.
const customersPage = (branchId, search, mood, visit, page) => ({
  key: `cu|${branchId || ""}|${search}|${mood}|${visitKey(visit)}|${page}`,
  fetch: (signal) => getCustomers({ branchId, search, mood, ...visitRange(visit), skip: page * PAGE_ROWS, take: PAGE_ROWS }, signal),
});
function customersPages(branchId, search, mood, visit, pages) {
  const parts = Array.from({ length: pages }, (_, page) => customersPage(branchId, search, mood, visit, page));
  return {
    key: `cus|${branchId || ""}|${search}|${mood}|${visitKey(visit)}|${pages}`,
    fetch: async () => {
      const results = await Promise.all(parts.map((part) => load(part.key, part.fetch)));
      const failed = results.find((r) => r.error);
      if (failed) return { data: null, error: failed.error };
      return { data: { ...results[results.length - 1].data, rows: results.flatMap((r) => r.data.rows) }, error: null };
    },
  };
}
// The keys of every customer matching search, mood and last visit (SELECT ALL, ALL CUSTOMERS).
const customerKeys = (branchId, search, mood, visit) =>
  load(`cuk|${branchId || ""}|${search}|${mood}|${visitKey(visit)}`, (signal) =>
    getCustomers({ branchId, search, mood, ...visitRange(visit), onlyKeys: true }, signal)
  );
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

// CUSTOMERS (owners, and branch managers, who get their own branch's customers): everyone who left a phone number when rating (with or without a name),
// one row per customer, kept as contacts for offers, news and new launches. All time (the time filter
// doesn't apply: a contact book keeps everyone), or LAST VISIT: only those who rated in a time (Today, Last 7
// days…, a day or a range on the calendar; the numbers above follow it); follows the branch picker. Clicking a
// customer opens their visits: what they ordered and rated each time (CustomerHistory.jsx). The database groups the reviews
// into customers, counts, searches and filters (supabase/dashboard.sql dashboard_customers); the tab loads
// PAGE_ROWS at a time (SHOW MORE for the next), kept in memory (lib/queryCache.js), so it opens at once after the
// first visit; a skeleton shows the first time. Happy / Unhappy: by the customer's latest rating.
// EXPORT CSV downloads the list as filtered. SEND MESSAGE turns on round ticks on this same list: tick
// customers (or SELECT ALL), then CONTINUE opens the send view with them at the side, where the owner
// writes the message and sends it one by one on WhatsApp (SendPanel.jsx). The back button (CUSTOMERS)
// returns to the list; CHANGE comes back with the same customers ticked. Super admin can switch SEND MESSAGE off for a shop
// (Alerts and AI): asked again every minute, so it comes and goes while the dashboard stays open.
// branchId: one branch, or null for all; nameOf(id) → branch name; showBranch: add the BRANCH column.
export default function CustomersTab({ branchId, nameOf, showBranch }) {
  const [filter, setFilter] = useState("all");
  const [visit, setVisit] = useState(ANY_TIME);
  const [opened, setOpened] = useState(null); // the customer whose visits are open (a row)
  const closeHistory = useCallback(() => setOpened(null), []);
  const [search, setSearch] = useState("");
  const canSend = Boolean(useQuery("customers-setting", () => fetchCustomersSettings()).data?.send);
  const [choosing, setSelecting] = useState(false);
  const selecting = canSend && choosing;
  const [selected, setSelected] = useState(() => new Set());
  const [pages, setPages] = useState(1);
  const [note, setNote] = useState("");
  const [screen, setView] = useState("list"); // "list" | "send"
  const view = canSend ? screen : "list";
  const [chosen, setChosen] = useState(() => new Set()); // who the message goes to (keys), set by CONTINUE
  const [chosenId, setChosenId] = useState(0); // goes up whenever `chosen` changes (their details are asked for again)
  const [sent, setSent] = useState(() => new Set()); // customers WhatsApp was opened for (this visit)
  const [shownKeys, setShownKeys] = useState(null); // { of, keys }: every matching customer, once SELECT ALL asked
  const [busy, setBusy] = useState(false); // SELECT ALL / EXPORT waiting for the database
  const q = useDebounced(search.trim().toLowerCase(), 300);
  const of = `${branchId || ""}|${q}|${filter}|${visitKey(visit)}`;

  const list = customersPages(branchId, q, filter, visit, pages);
  const listQuery = useQuery(list.key, list.fetch);
  const data = listQuery.data; // { counts, n, rows } (the last shown while another search or filter loads)
  const picks = useQuery(view === "send" && chosen.size ? `cup|${branchId || ""}|${chosenId}` : null, (signal) =>
    getCustomers({ branchId, pick: [...chosen] }, signal)
  );

  // a new search, filter or branch starts again at the first page
  useEffect(() => setPages(1), [q, filter, visit, branchId]);

  function choose(keys) {
    setChosen(new Set(keys));
    setChosenId((n) => n + 1);
  }

  // SEND MESSAGE / CHANGE: tick customers on the list (the ones already chosen stay ticked)
  function startChoosing() {
    setSelected(new Set(chosen));
    setSelecting(true);
    setView("list");
  }

  // CONTINUE: the ticked customers get the message
  function continueToSend() {
    choose(selected);
    setSelecting(false);
    setView("send");
  }

  // a note ("Copied 12 numbers") fades after a few seconds
  useEffect(() => {
    if (!note) return undefined;
    const timer = setTimeout(() => setNote(""), 3500);
    return () => clearTimeout(timer);
  }, [note]);

  const counts = data?.counts || { all: 0, happy: 0, unhappy: 0 };
  const shownCount = data?.n || 0; // customers matching the search and filter
  const visible = data?.rows || [];
  const chosenList = picks.data?.rows || [];
  // every matching customer's key, when known (all on screen, or asked for by SELECT ALL)
  const matchingKeys = visible.length >= shownCount ? visible.map((c) => c.key) : shownKeys?.of === of ? shownKeys.keys : null;
  const allShownPicked = shownCount > 0 && Boolean(matchingKeys) && matchingKeys.every((key) => selected.has(key));
  const share = (n) => (counts.all ? Math.round((n / counts.all) * 100) : 0);

  function toggle(key) {
    setSelected((set) => {
      const next = new Set(set);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  // SELECT ALL: every customer matching the search and filter (their keys are asked for once, if not all shown)
  async function toggleAll() {
    let keys = matchingKeys;
    if (!keys) {
      setBusy(true);
      const { data: found, error: keysError } = await customerKeys(branchId, q, filter, visit);
      setBusy(false);
      if (keysError) return setNote(DASHBOARD_ERRORS.updateFailed);
      keys = found.keys;
      setShownKeys({ of, keys });
    }
    const unpick = allShownPicked;
    setSelected((set) => {
      const next = new Set(set);
      keys.forEach((key) => (unpick ? next.delete(key) : next.add(key)));
      return next;
    });
  }

  // ALL CUSTOMERS (the send view): everyone of the last visit chosen, whatever the search
  async function chooseEveryone() {
    setBusy(true);
    const { data: found, error: keysError } = await customerKeys(branchId, "", "all", visit);
    setBusy(false);
    if (keysError) return setNote(DASHBOARD_ERRORS.updateFailed);
    choose(found.keys);
  }

  function stopSelecting() {
    setSelecting(false);
    setSelected(new Set());
  }

  // EXPORT CSV: every customer matching the search and filter, loaded only now
  async function exportList(suffix) {
    setBusy(true);
    const { data: all, error: exportError } = await getCustomers({ branchId, search: q, mood: filter, ...visitRange(visit), take: shownCount });
    setBusy(false);
    if (exportError) return setNote(DASHBOARD_ERRORS.updateFailed);
    exportCustomersCsv(all.rows, suffix, showBranch ? nameOf : null);
    setNote(`Downloaded ${plural(all.rows.length, "customer")} as a CSV file.`);
  }

  if (!data) {
    if (listQuery.error) {
      return (
        <p className="msg load-error">
          {DASHBOARD_ERRORS.updateFailed}{" "}
          <button className="lnk" onClick={listQuery.reload}>
            TRY AGAIN
          </button>
        </p>
      );
    }
    return <CustomersSkeleton />;
  }

  const filterSuffix = [filter === "all" ? "" : filter, visitSuffix(visit)].filter(Boolean).join("-");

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
        {counts.all > 0 && view === "list" && (
          <div className="cu-actions">
            {selecting ? (
              <span className="cu-choose-hint">
                <Icon name="chat" size={15} /> Tick who gets the message
              </span>
            ) : (
              <>
                {canSend && (
                  <button
                    type="button"
                    className="tbtn primary-btn"
                    onClick={startChoosing}
                  >
                    <Icon name="chat" size={15} /> SEND MESSAGE
                  </button>
                )}
                <button
                  type="button"
                  className="tbtn"
                  onClick={() => exportList(filterSuffix)}
                  disabled={!shownCount || busy}
                >
                  <Icon name="download" size={15} /> EXPORT CSV
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {view === "send" && counts.all > 0 ? (
        chosen.size && (!picks.data || picks.previous) ? (
          <div className="cu-empty panel" role="status" aria-label="Loading the chosen customers">
            <Bone w={46} h={46} r={999} />
            <Bone w={180} h={12} />
            <Bone w={240} h={10} />
          </div>
        ) : chosenList.length === 0 ? (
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
                onClick={chooseEveryone}
                disabled={busy}
              >
                <Icon name="users" size={15} /> ALL{" "}
                {counts.all.toLocaleString()} CUSTOMERS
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

          {counts.all === 0 && visit.preset === "all" ? (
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
                    onChange={(e) => setSearch(e.target.value)}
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
                      onClick={() => setFilter(value)}
                    >
                      {label} <small>{counts[value].toLocaleString()}</small>
                    </button>
                  ))}
                </div>
                <TimeFilter label="Last visit" value={visit} onChange={setVisit} initial={ANY_TIME} />
              </div>

              {note && (
                <p className="cu-note" role="status">
                  {note}
                </p>
              )}

              {shownCount === 0 ? (
                <p className="msg empty">No customers match.</p>
              ) : (
                <div className={listQuery.previous ? "cu-table-box stale" : "cu-table-box"} aria-busy={listQuery.previous}>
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
                                disabled={busy}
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
                            onClick={() => (selecting ? toggle(c.key) : setOpened(c))}
                            onKeyDown={(e) => !selecting && e.key === "Enter" && setOpened(c)}
                            tabIndex={selecting ? undefined : 0}
                            aria-label={selecting ? undefined : `${c.name || c.phone}: see their visits`}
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
                              {Number(c.average).toFixed(1)}{" "}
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
                  {shownCount.toLocaleString()}
                </span>
                {shownCount > visible.length && (
                  <button
                    type="button"
                    className="tbtn"
                    onClick={() => setPages((n) => n + 1)}
                    disabled={listQuery.previous}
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
                    <b>{selected.size.toLocaleString()}</b> selected
                    <button
                      type="button"
                      className="lnk"
                      onClick={toggleAll}
                      disabled={!shownCount || busy}
                    >
                      {allShownPicked
                        ? "UNSELECT ALL"
                        : `SELECT ALL ${shownCount.toLocaleString()}`}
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
                      disabled={!selected.size}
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

      {opened && <CustomerHistory customer={opened} branchId={branchId} nameOf={showBranch ? nameOf : null} onClose={closeHistory} />}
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
