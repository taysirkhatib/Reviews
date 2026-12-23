import { useLayoutEffect, useState } from "react";
import { SETTINGS } from "../src/core/routes";
import { STATE_NAMES, initials, shopHost, shopUrl, stateOf, updateShop, workIn } from "./lib/shops";
import { typeOf } from "./lib/types";
import Branches from "./parts/Branches";
import Logins from "./parts/Logins";
import Features from "./parts/Features";
import Look from "./parts/Look";
import Billing from "./parts/Billing";
import Details from "./parts/Details";

// ONE SHOP: its address and state up top (open it as the shop, its rating page, suspend or turn back on), then its
// branches, logins and features, and beside them its look, billing and details.
export default function ShopPage({ shop, reload }) {
  const [asking, setAsking] = useState(false);
  const [message, setMessage] = useState("");

  // before the sections load anything: every request is about this shop
  useLayoutEffect(() => {
    if (shop) workIn(shop);
  }, [shop]);

  if (!shop) {
    return (
      <p className="empty">
        No shop has this address. <a href="#/">All shops</a>
      </p>
    );
  }

  async function setStatus(status) {
    const { error } = await updateShop(shop.id, { status });
    setMessage(error?.message || "");
    setAsking(false);
    if (!error) reload();
  }

  const state = stateOf(shop);
  const since = new Date(shop.created_at).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
  return (
    <>
      <a className="back" href="#/">
        ← All shops
      </a>
      <header className="head">
        <div className="shop-name big">
          <span className="avatar">{initials(shop.name)}</span>
          <span>
            <span className="row">
              <h1>{shop.name}</h1>
              <span className={`pill ${state}`}>● {STATE_NAMES[state]}</span>
            </span>
            <small>
              {shopHost(shop.slug)} · {typeOf(shop.business_type).name} · since {since} · +{shop.country_code},{" "}
              {shop.time_zone.replace(/_/g, " ")}
            </small>
          </span>
        </div>
        <div className="actions">
          <a className="btn ghost" href={shopUrl(shop.slug, SETTINGS)} target="_blank" rel="noopener noreferrer">
            Open as shop ↗
          </a>
          <a className="btn ghost" href={shopUrl(shop.slug)} target="_blank" rel="noopener noreferrer">
            Rating page ↗
          </a>
          {shop.status === "setup" ? (
            <a className="btn" href={`#/new/${shop.slug}`}>
              Continue setup
            </a>
          ) : shop.status === "suspended" ? (
            <button type="button" className="btn" onClick={() => setStatus("active")}>
              Turn back on
            </button>
          ) : (
            <button type="button" className="btn ghost red" onClick={() => setAsking(true)}>
              Suspend
            </button>
          )}
        </div>
      </header>
      {asking && (
        <div className="note red">
          <b>Suspend {shop.name}?</b>
          <span>Its rating page stops taking ratings and its logins can&apos;t sign in. Its data stays until you delete it.</span>
          <div className="row">
            <button type="button" className="btn small red" onClick={() => setStatus("suspended")}>
              Suspend
            </button>
            <button type="button" className="link" onClick={() => setAsking(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {message && <p className="msg error">{message}</p>}

      <div className="split">
        <div className="col wide">
          <Branches shop={shop} onChange={reload} />
          <Logins shop={shop} onChange={reload} />
          <Features shop={shop} />
        </div>
        <div className="col side">
          <Look shop={shop} />
          <Billing shop={shop} onChange={reload} />
          <Details shop={shop} onChange={reload} />
        </div>
      </div>
    </>
  );
}
