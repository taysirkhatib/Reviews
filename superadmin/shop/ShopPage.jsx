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
import Questions from "./Questions";
import Reports from "./Reports";
import ReviewsPageSettings from "./ReviewsPageSettings";
import ShopPanel from "./ShopPanel";
import Summary from "./Summary";
import Tables from "./Tables";
import Words from "./Words";

// ONE SHOP: its panel, and the part that is open. Each part gets `shop` (its row in the list of shops) and `shops`, and asks
// for the rest itself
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
  const Part = PARTS[section];
  return (
    <div className="shop">
      <ShopPanel shop={shop} section={section} />
      <div className="shop-main">
        <Part shop={shop} shops={shops} />
      </div>
    </div>
  );
}
