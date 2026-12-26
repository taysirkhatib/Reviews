import { useEffect } from "react";
import { isConfigured } from "../src/core/env";
import Frame from "./frame/Frame";
import { useShops } from "./lib/data";
import { ERRORS } from "./lib/errors";
import { can } from "./lib/me";
import { shopHref, useRoute } from "./lib/route";
import { pagesFor, SECTIONS } from "./lib/sections";
import { askMe, SESSION, start } from "./lib/session";
import NewShop from "./new/NewShop";
import Account from "./pages/Account";
import Activity from "./pages/Activity";
import Admins from "./pages/Admins";
import AiUse from "./pages/AiUse";
import Billing from "./pages/Billing";
import Customers from "./pages/Customers";
import Database from "./pages/Database";
import Health from "./pages/Health";
import Overview from "./pages/Overview";
import Shops from "./pages/Shops";
import ShopPage from "./shop/ShopPage";
import SignIn from "./signin/SignIn";
import Elsewhere from "./ui/Elsewhere";
import ErrorBoundary from "./ui/ErrorBoundary";
import { LogoR } from "./ui/Icon";
import { Button, Card, Lines, LinkButton } from "./ui/Parts";
import { closePopup } from "./ui/Popup";

// THE SUPER ADMIN SITE (admin.rately.com): signing in (lib/session.js), and behind it every page in one frame. The addresses
// are in lib/route.js, who sees which page in lib/sections.js. The database decides what an admin may really do.
export default function App() {
  const { state, note } = SESSION.use();
  useEffect(() => (isConfigured ? start() : undefined), []);
  // signed out: nothing stays open for whoever signs in next
  useEffect(() => {
    if (state !== "in") closePopup();
  }, [state]);

  if (!isConfigured) return <Note>{ERRORS.notConfigured}</Note>;
  if (state === "asking") return <Opening />;
  if (state === "failed") {
    return (
      <Note>
        {note}
        <Button kind="line" onClick={askMe}>
          Try again
        </Button>
      </Note>
    );
  }
  return state === "in" ? <Site /> : <SignIn />;
}
// the logo, for whoever waits longer than a moment (styles/signin.css)
const Opening = () => (
  <main className="opening logo" aria-busy="true" aria-label="Loading">
    <i>
      <LogoR size={26} />
    </i>
  </main>
);
const Note = ({ children }) => (
  <main className="opening">
    <section className="card blank" role="alert">
      {children}
    </section>
  </main>
);

function Site() {
  const { data: shops, error } = useShops();
  const route = useRoute();
  return (
    <Frame shops={shops} error={error}>
      {shops ? (
        <ErrorBoundary at={route}>
          <Page shops={shops} route={route} />
        </ErrorBoundary>
      ) : (
        !error && (
          <Card>
            <Lines count={9} />
          </Card>
        )
      )}
    </Frame>
  );
}

const PAGES = { "": Overview, shops: Shops, customers: Customers, billing: Billing, ai: AiUse, health: Health, database: Database, activity: Activity, admins: Admins, account: Account };

function Page({ shops, route: { page, shop: slug, section } }) {
  if (page === "shop") {
    const shop = shops.find((s) => s.slug === slug);
    if (!shop || shop.status === "deleted") {
      return (
        <section className="card blank">
          <h2>{shop ? `${shop.name} is deleted` : "There is no shop at this address"}</h2>
          <LinkButton kind="line" href="#/shops">
            All shops
          </LinkButton>
        </section>
      );
    }
    if (shop.status === "setup") return <Elsewhere to={`#/new/${slug}`} />;
    if (!SECTIONS[section] || !can(SECTIONS[section][1])) return <Elsewhere to={shopHref(shop)} />;
    return <ShopPage key={shop.id} shop={shop} shops={shops} section={section} />;
  }
  if (!pagesFor().some(([id]) => id === page)) return <Elsewhere to="#/" />;
  if (page === "new") return <NewShop shops={shops} slug={slug} />;
  const Open = PAGES[page];
  return <Open shops={shops} />;
}
