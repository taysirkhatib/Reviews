import { useState } from "react";
import { STATE_NAMES, daysLate, formatDay, initials, shopHost, stateOf } from "./lib/shops";
import { typeOf } from "./lib/types";

const FILTERS = [
  ["all", "All"],
  ["active", "Active"],
  ["due", "Due"],
  ["setup", "Setting up"],
  ["suspended", "Suspended"],
];
const number = (n) => Number(n).toLocaleString("en");
const plural = (n, word) => `${number(n)} ${word}${n === 1 ? "" : "s"}`;

// OVERVIEW: every shop on Rately: the totals, the shops list (search, filter by state) and what needs doing.
export default function Overview({ shops }) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const withState = shops.map((shop) => ({ ...shop, state: stateOf(shop) }));
  const count = (state) => withState.filter((shop) => shop.state === state).length;
  const live = withState.filter((shop) => shop.state === "active" || shop.state === "due");
  const due = withState.filter((shop) => shop.state === "due");
  const setup = withState.filter((shop) => shop.state === "setup");
  const ratings = shops.reduce((sum, shop) => sum + shop.ratings_30d, 0);
  const before = shops.reduce((sum, shop) => sum + shop.ratings_before, 0);
  const change = before ? Math.round(((ratings - before) / before) * 100) : null;
  const words = search.trim().toLowerCase();
  const shown = withState.filter(
    (shop) =>
      (filter === "all" || shop.state === filter) &&
      (!words || `${shop.name} ${shop.slug}`.toLowerCase().includes(words))
  );

  return (
    <>
      <header className="head">
        <div>
          <h1>Overview</h1>
          <p>Every shop on Rately: who has paid, who needs you, and how ratings are going.</p>
        </div>
        <div className="actions">
          <label className="search">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input type="search" placeholder="Search shops" aria-label="Search shops" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
          <a className="btn" href="#/new">
            <span className="plus">+</span>New shop
          </a>
        </div>
      </header>

      <section className="stats" aria-label="Totals">
        <div className="card stat">
          <span>Active shops</span>
          <b>
            {live.length}
            <small> / {shops.length}</small>
          </b>
          <span>
            {count("suspended")} suspended · {setup.length} setting up
          </span>
        </div>
        <div className="card stat">
          <span>Branches billed</span>
          <b>{number(live.reduce((sum, shop) => sum + shop.branches, 0))}</b>
          <span>open branches of active shops</span>
        </div>
        <div className={due.length ? "card stat alert" : "card stat"}>
          <span>Payments due</span>
          <b>{due.length}</b>
          <span>{due.length ? `${due[0].name}, ${plural(daysLate(due[0]), "day")} late` : "Everyone has paid"}</span>
        </div>
        <div className="card stat">
          <span>Ratings, last 30 days</span>
          <b>{number(ratings)}</b>
          {change === null ? (
            <span>none in the 30 days before</span>
          ) : (
            <span className={change >= 0 ? "up" : "down"}>
              {change >= 0 ? "▲" : "▼"} {Math.abs(change)}% vs the 30 days before
            </span>
          )}
        </div>
        <div className="card stat">
          <span>AI reports this month</span>
          <b>{number(shops.reduce((sum, shop) => sum + shop.ai_reports_month, 0))}</b>
          <span>on your OpenAI key</span>
        </div>
      </section>

      <div className="split">
        <section className="card wide" aria-labelledby="shops-h">
          <div className="card-head">
            <h2 id="shops-h">Shops</h2>
            <div className="tabs" role="group" aria-label="Filter shops">
              {FILTERS.map(([id, name]) => (
                <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>
                  {name} {id === "all" ? shops.length : count(id)}
                </button>
              ))}
            </div>
          </div>
          <div className="scroll">
            <table className="t shops">
              <thead>
                <tr>
                  <th scope="col">Shop</th>
                  <th scope="col">Branches</th>
                  <th scope="col">Status</th>
                  <th scope="col">Paid until</th>
                  <th scope="col">Ratings 30d</th>
                  <th scope="col">Average</th>
                  <th scope="col">
                    <span className="sr">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((shop) => (
                  <tr key={shop.id} className={shop.state === "suspended" ? "dim" : undefined}>
                    <th scope="row">
                      <ShopName shop={shop} />
                    </th>
                    <td>{shop.branches}</td>
                    <td>
                      <span className={`pill ${shop.state}`}>● {STATE_NAMES[shop.state]}</span>
                    </td>
                    <td className={shop.state === "due" ? "late" : shop.paid_until ? undefined : "muted"}>
                      {shop.paid_until ? formatDay(shop.paid_until) : "Not billed yet"}
                    </td>
                    <td>{shop.ratings_30d ? number(shop.ratings_30d) : "—"}</td>
                    <td>{shop.average_30d ? `${shop.average_30d} ★` : "—"}</td>
                    <td>
                      {shop.state === "setup" ? (
                        <a className="go" href={`#/new/${shop.slug}`}>Continue →</a>
                      ) : (
                        <a className="go" href={`#/shop/${shop.slug}`}>Manage →</a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!shown.length && <p className="empty">{shops.length ? "No shop matches." : "No shops yet: add the first one."}</p>}
          </div>
        </section>

        <section className="card side" aria-labelledby="needs-h">
          <h2 id="needs-h">Needs you</h2>
          {due.map((shop) => (
            <div key={shop.id} className="note red">
              <b>{shop.name} hasn&apos;t paid</b>
              <span>
                Paid until {formatDay(shop.paid_until)} · {plural(shop.branches, "branch")}
              </span>
              <a className="btn small" href={`#/shop/${shop.slug}`}>
                Record payment
              </a>
            </div>
          ))}
          {setup.map((shop) => (
            <div key={shop.id} className="note gold">
              <b>{shop.name}: still setting up</b>
              <span>
                {plural(shop.branches, "branch")}
                {shop.owners ? "" : " · owner login not made yet"}
              </span>
              <a className="go" href={`#/new/${shop.slug}`}>
                Continue setup →
              </a>
            </div>
          ))}
          {!due.length && !setup.length && <p className="muted">Nothing right now.</p>}
        </section>
      </div>
    </>
  );
}

function ShopName({ shop }) {
  return (
    <div className="shop-name">
      <span className="avatar">{initials(shop.name)}</span>
      <span>
        <a href={`#/${shop.status === "setup" ? "new" : "shop"}/${shop.slug}`}>{shop.name}</a>
        <small>
          {shopHost(shop.slug)} · {typeOf(shop.business_type).name}
        </small>
      </span>
    </div>
  );
}
