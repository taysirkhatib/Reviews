import { useEffect, useState } from "react";
import AppBar from "../ui/AppBar";
import Card from "../ui/Card";
import Splash from "../ui/Splash";
import Dashboard from "./dashboard/Dashboard";
import { getSession, levelOf, onAuthChange, roleOf } from "../core/auth";
import { isConfigured } from "../core/supabase";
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
import CodeStep from "./login/CodeStep";
import NoAccess from "./login/NoAccess";

// The settings page loads only for the super admin and owners: fetched in the background once one is on the dashboard, so opening
// it is instant (and the switch can be animated, see core/useHashRoute.js).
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

// Where this address should send this visitor instead, or null to show it.
//   signed out           → /#/login (the page they asked for is remembered for after sign-in)
//   signed in, at login  → the remembered page, else the dashboard
//   Settings, not super admin or owner → the dashboard
// who may open Settings: the super admin everything, owners some of it (SettingsPage.jsx)
const SETTINGS_ROLES = ["superadmin", "owner"];

function redirectFor(hash, session) {
  const tidy = tidyRoute(hash);
  if (tidy) return tidy;
  const path = routeOf(hash);
  if (!session) return path === LOGIN ? null : LOGIN;
  if (path === LOGIN) return rememberedPage() || DASHBOARD;
  if (isSettings(path) && !SETTINGS_ROLES.includes(roleOf(session))) return DASHBOARD;
  return null;
}

// THE OWNER AREA (/#/login, /#/dashboard…, /#/settings; see src/core/routes.js). Shows the login until someone
// is signed in, then by account role (supabase/migrations/001_shops.sql):
//   superadmin → after the 6-digit code (CodeStep), the dashboard, and Settings at /#/settings (each links to the other)
//   owner      → the same, every branch; Settings without Accounts, Data and AI reports, Branches to look at only
//   branch     → the dashboard of its own branch
//   none       → "no access"
// Owners and branches only at their own shop's address (core/shop.js); the super admin at any.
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
  const canSettings = Boolean(session) && SETTINGS_ROLES.includes(roleOf(session));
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
  if (role === "superadmin" && levelOf(session) !== "aal2") return <CodeStep />;
  if (role && role !== "superadmin" && session.user.app_metadata?.shop_id !== SHOP.id) {
    return <NoAccess email={session.user.email} otherShop />;
  }
  const tab = tabOf(hash) || "overview";
  const account = { email: session.user.email, role };
  const openTab = (value) => go(TAB_ROUTES[value]);
  const branchId = session.user.app_metadata?.branch_id;
  if (role === "branch" && branchId) return <Dashboard tab={tab} onTabChange={openTab} account={account} lockedBranchId={branchId} />;
  if (!SETTINGS_ROLES.includes(role)) return <NoAccess email={session.user.email} />;

  if (isSettings(hash)) {
    if (!SettingsPage) return <Splash />;
    return (
      <SettingsPage
        email={session.user.email}
        role={role}
        section={settingsTabOf(hash)}
        onOpenSection={(key) => go(SETTINGS_ROUTES[key] || SETTINGS, { top: true })}
        onOpenDashboard={(to) => go(to ? TAB_ROUTES[to] || DASHBOARD : lastDashboard, { top: true })}
      />
    );
  }
  return <Dashboard tab={tab} onTabChange={openTab} account={account} onOpenSettings={() => go(SETTINGS, { top: true })} />;
}
