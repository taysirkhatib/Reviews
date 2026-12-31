import { useEffect, useState } from "react";
import AppBar from "../ui/AppBar";
import Card from "../ui/Card";
import Splash from "../ui/Splash";
import Unavailable from "../customer/components/Unavailable";
import Dashboard from "./dashboard/Dashboard";
import { getSession, onAuthChange, pagesOf as pagesGiven, roleOf } from "../core/auth";
import { PAGES } from "../core/pages";
import { isConfigured } from "../core/supabase";
import { usernameOf } from "../core/usernames";
import { SHOP, ensureShop } from "../core/shop";
import {
  DASHBOARD,
  LOGIN,
  SETTINGS,
  SETTINGS_ROUTES,
  TAB_ROUTES,
  forgetPage,
  go,
  isSettings,
  rememberPage,
  rememberedPage,
  routeOf,
  settingsTabOf,
  tabOf,
  tidyRoute,
} from "../core/routes";
import LoginPage from "./login/LoginPage";
import NoAccess from "./login/NoAccess";

// The settings page loads only for owners: fetched in the background once one is on the dashboard, so opening it is
// instant (and the switch can be animated, see core/useHashRoute.js).
let SettingsPage = null;
let settingsLoading = null;
const loadSettings = () => {
  settingsLoading ||= import("./settings/SettingsPage").then((module) => {
    SettingsPage = module.default;
  });
  return settingsLoading;
};

// The dashboard tab open before Settings, for going back to it.
let lastDashboard = DASHBOARD;

// A custom login's pages, without Settings > Reviews page while super admin has that page off (null: the other roles).
const pagesOf = (session) => pagesGiven(session)?.filter((key) => key !== "reviews-page" || PAGES.reviews.enabled) ?? null;

// The first page a login opens: Overview, or the first of a custom login's pages (null: it has none).
// (Settings > Branches is no page of its own there: "branches" is the dashboard's tab.)
const SETTINGS_PAGES = Object.keys(SETTINGS_ROUTES).filter((key) => key !== "branches");
function homeOf(pages) {
  if (!pages) return DASHBOARD;
  const tab = Object.keys(TAB_ROUTES).find((key) => pages.includes(key));
  return TAB_ROUTES[tab] || SETTINGS_ROUTES[SETTINGS_PAGES.find((key) => pages.includes(key))] || null;
}
const hasSettings = (session) => roleOf(session) === "owner" || SETTINGS_PAGES.some((key) => pagesOf(session)?.includes(key));

// Where this address should send this visitor instead, or null to show it.
//   signed out           → /#/login (the page they asked for is remembered for after sign-in)
//   signed in, at login  → the remembered page, else their first page
//   a page they don't have → their first page
function redirectFor(hash, session) {
  const tidy = tidyRoute(hash);
  if (tidy) return tidy;
  const path = routeOf(hash);
  if (!session) return path === LOGIN ? null : LOGIN;
  const pages = pagesOf(session);
  const home = homeOf(pages);
  if (path === LOGIN) return rememberedPage() || home || DASHBOARD;
  if (isSettings(path) && !hasSettings(session)) return home;
  const section = settingsTabOf(path);
  if (pages && path !== SETTINGS && (section === "branches" || !pages.includes(section || tabOf(path)))) return home;
  return null;
}

// THE OWNER AREA (/#/login, /#/dashboard…, /#/settings; see src/core/routes.js). Shows the login until someone
// is signed in, then by account role (supabase/migrations/001_shops.sql):
//   owner      → the dashboard of every branch, and Settings at /#/settings (each links to the other)
//   branch     → a branch's manager: the dashboard of that branch
//   custom     → the pages super admin switched on for it (core/loginPages.js), of one branch or all of them
//   none       → "no access"
// Each only at their own shop's address (core/shop.js). Everything else about a shop (branches, logins, data, AI
// reports, look, words) is managed in super admin, which has its own site (superadmin/): its accounts get "no access" here.
export default function AdminArea({ hash }) {
  const [session, setSession] = useState(undefined); // undefined = still checking

  useEffect(() => {
    if (!isConfigured) return undefined;
    let active = true;
    // the shop too, in case the first lookup failed: an account is checked against it
    Promise.all([getSession(), ensureShop()]).then(([s]) => active && setSession(s));
    const stopListening = onAuthChange(setSession);
    return () => {
      active = false;
      stopListening();
    };
  }, []);

  const target = isConfigured && session !== undefined ? redirectFor(hash, session) : null;
  const canSettings = Boolean(session) && hasSettings(session);
  const [, setSettingsReady] = useState(Boolean(SettingsPage));

  useEffect(() => {
    if (!canSettings || SettingsPage) return undefined;
    let alive = true;
    loadSettings().then(() => alive && setSettingsReady(true));
    return () => {
      alive = false;
    };
  }, [canSettings]);

  if (tabOf(hash)) lastDashboard = routeOf(hash);

  useEffect(() => {
    if (!target) return;
    const path = routeOf(hash);
    if (!session && target === LOGIN) rememberPage(path);
    if (session && path === LOGIN) forgetPage();
    go(target, { replace: true, top: true });
  }, [target, hash, session]);

  if (!isConfigured) {
    return (
      <Card>
        <AppBar />
        <p className="msg">Add your Supabase details in .env first.</p>
      </Card>
    );
  }
  if (session === undefined || target) return <Splash />;
  if (!session) return <LoginPage />;

  const role = roleOf(session);
  const username = usernameOf(session.user.email);
  if (role === "superadmin") return <NoAccess username={username} why="superadmin" />;
  if (!SHOP.id) return <Unavailable reason="offline" />;
  if (role && session.user.app_metadata?.shop_id !== SHOP.id) return <NoAccess username={username} why="shop" />;
  const tab = tabOf(hash) || "overview";
  const { branch_id: branchId, title } = session.user.app_metadata || {};
  const pages = pagesOf(session);
  const account = { username, role, title, pages };
  const openTab = (value) => go(TAB_ROUTES[value]);
  if (role === "branch" ? !branchId : role !== "owner" && !(pages && homeOf(pages))) return <NoAccess username={username} />;

  if (isSettings(hash)) {
    if (!SettingsPage) return <Splash />;
    return (
      <SettingsPage
        account={account}
        lockedBranchId={branchId}
        section={settingsTabOf(hash)}
        onOpenSection={(key) => go(SETTINGS_ROUTES[key] || SETTINGS, { top: true })}
        onOpenDashboard={(to) => go(to ? TAB_ROUTES[to] || DASHBOARD : lastDashboard, { top: true })}
      />
    );
  }
  const openSettings = canSettings ? () => go(SETTINGS, { top: true }) : undefined;
  return <Dashboard tab={tab} onTabChange={openTab} account={account} lockedBranchId={branchId} onOpenSettings={openSettings} />;
}
