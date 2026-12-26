import { dayOf, show } from "../lib/days";
import { shopHref } from "../lib/route";
import { tabsFor } from "../lib/sections";
import { countryName, hostOf, lateText, stateOf, typeName } from "../lib/shops";
import { openRatingPage } from "../popups/Codes";
import { openPay } from "../popups/Pay";
import { Button, IconButton, Mark, ShopLogo, Tabs } from "../ui/Parts";
import { copy } from "../ui/Qr";
import Alerts from "./Alerts";
import Billing from "./Billing";
import Branches from "./Branches";
import Calendar from "./Calendar";
import Data from "./Data";
import Details from "./Details";
import Effects from "./Effects";
import Logins from "./Logins";
import Look from "./Look";
import Overview from "./Overview";
import { Back, TurnOn } from "./parts";
import Questions from "./Questions";
import Reports from "./Reports";
import ReviewsPageSettings from "./ReviewsPageSettings";
import Summary from "./Summary";
import Tables from "./Tables";
import Words from "./Words";

// ONE SHOP: who it is and how it stands on top, its tabs, and the part that is open. Each part gets `shop` (its row in the
// list of shops) and `shops`, and asks for the rest itself
const PARTS = {
  overview: Overview,
  summary: Summary,
  calendar: Calendar,
  reports: Reports,
  look: Look,
  words: Words,
  questions: Questions,
  effects: Effects,
  reviews: ReviewsPageSettings,
  branches: Branches,
  tables: Tables,
  logins: Logins,
  billing: Billing,
  details: Details,
  alerts: Alerts,
  data: Data,
};

export default function ShopPage({ shop, shops, section }) {
  const state = stateOf(shop);
  const Part = PARTS[section];
  return (
    <>
      <div className="shop-head">
        <Back />
        <section className={section === "overview" ? "card shop-card full" : "card shop-card"}>
          <header className="head">
            <div className="who">
              <ShopLogo shop={shop} size={58} />
              <div>
                <div className="named">
                  <h1>{shop.name}</h1>
                  <Mark state={state}>{state === "late" && lateText(shop)}</Mark>
                </div>
                <p>
                  <span>
                    {hostOf(shop)}
                    <IconButton icon="copy" label="Copy the address" onClick={() => copy(`https://${hostOf(shop)}`)} />
                  </span>
                  <span>
                    {typeName(shop)}, {countryName(shop.country)}
                  </span>
                  <span>With Rately since {show(dayOf(shop.since), { month: "long", year: "numeric" })}</span>
                </p>
              </div>
            </div>
            <div className="acts">
              <Button kind="line" icon="open" onClick={() => openRatingPage(shop)}>
                Rating page
              </Button>
              {state === "suspended" ? (
                <TurnOn shop={shop} />
              ) : (
                <Button need="money" onClick={() => openPay(shop)}>
                  Record payment
                </Button>
              )}
            </div>
          </header>
          <Tabs label={shop.name} links={tabsFor().map(([name, ids]) => [shopHref(shop, ids[0]), name, ids.includes(section)])} />
        </section>
      </div>
      <Part shop={shop} shops={shops} />
    </>
  );
}
