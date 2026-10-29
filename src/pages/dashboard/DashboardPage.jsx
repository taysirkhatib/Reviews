import { useEffect, useState } from "react";
import AppBar from "../../shared/components/AppBar";
import Card from "../../shared/components/Card";
import Dashboard from "./Dashboard";
import { getSession, onAuthChange } from "../../shared/lib/api";
import { isConfigured } from "../../shared/lib/supabase";
import LoginPage from "../login/LoginPage";

// Shows the login screen until the owner is signed in, then the dashboard.
export default function DashboardPage() {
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
  if (session === undefined) {
    return (
      <Card>
        <AppBar />
        <p className="msg">Loading…</p>
      </Card>
    );
  }
  return session ? <Dashboard /> : <LoginPage />;
}
