import { lazy, Suspense, useEffect, useState } from "react";
import AppBar from "../ui/AppBar";
import Card from "../ui/Card";
import Splash from "../ui/Splash";
import Dashboard from "./dashboard/Dashboard";
import { getSession, onAuthChange, roleOf } from "../core/auth";
import { isConfigured } from "../core/supabase";
import LoginPage from "./login/LoginPage";
import NoAccess from "./login/NoAccess";

// The settings page loads only for admins.
const SettingsPage = lazy(() => import("./settings/SettingsPage"));

const SETTINGS_HASH = "#/admin";
const DASHBOARD_HASH = "#/admin/dashboard";

function go(hash) {
  window.location.hash = hash;
  window.scrollTo(0, 0);
}

// THE OWNER AREA (/#/admin…): the login screen until someone is signed in, then by account role
// (supabase/roles.sql):
//   admin  → Settings at /#/admin, the dashboard at /#/admin/dashboard (each links to the other)
//   owner  → the dashboard, every branch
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

  if (!isConfigured) {
    return (
      <Card>
        <AppBar />
        <p className="msg">Add your Supabase details in .env first.</p>
      </Card>
    );
  }
  if (session === undefined) return <Splash />;
  if (!session) return <LoginPage />;

  const role = roleOf(session);
  if (role === "owner") return <Dashboard />;
  const branchId = session.user.app_metadata?.branch_id;
  if (role === "branch" && branchId) return <Dashboard lockedBranchId={branchId} />;
  if (role !== "admin") return <NoAccess email={session.user.email} />;

  if (hash === DASHBOARD_HASH) return <Dashboard onOpenSettings={() => go(SETTINGS_HASH)} />;
  return (
    <Suspense fallback={<Splash />}>
      <SettingsPage email={session.user.email} onOpenDashboard={() => go(DASHBOARD_HASH)} />
    </Suspense>
  );
}
