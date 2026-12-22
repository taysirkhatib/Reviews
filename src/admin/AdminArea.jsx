import { useEffect, useState } from "react";
import AppBar from "../ui/AppBar";
import Card from "../ui/Card";
import Splash from "../ui/Splash";
import Dashboard from "./dashboard/Dashboard";
import { getSession, onAuthChange, roleOf } from "../core/auth";
import { isConfigured } from "../core/supabase";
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

// The settings page loads only for admins and owners: fetched in the background once one is on the dashboard, so opening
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
//   Settings, not admin or owner → the dashboard
// who may open Settings: admins everything, owners some of it (SettingsPage.jsx)
const SETTINGS_ROLES = ["admin", "owner"];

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
// is signed in, then by account role (supabase/roles.sql):
//   admin  → the dashboard, and Settings at /#/settings (each links to the other)
//   owner  → the same, every branch; Settings without Accounts, Data and AI reports, Branches to look at only
//   branch → the dashboard of its own branch
//   none   → "no access"
export default function AdminArea({ hash }) {
  const [session, setSession] = useState(undefined); // undefined = still checking

  useEffect(() => {
    if (!isConfigured) return undefined;
    let active = true;
    getSession().then((s) => active && setSession(s));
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
