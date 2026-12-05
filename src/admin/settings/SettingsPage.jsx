import AppBar from "../../ui/AppBar";
import Card from "../../ui/Card";
import Icon from "../../ui/Icon";
import { signOut } from "../../core/auth";
import useAdminTheme from "../shell/useAdminTheme";
import ClearDataSection from "./sections/ClearDataSection";
import "../shell/admin.css";
import "./Settings.css";

// SETTINGS (admins only, see supabase/roles.sql): administration tools, grouped into sections.
// Shares the dashboard's look and light / dark theme. To add a section: a component in sections/, then a
// <SettingsGroup> below.
export default function SettingsPage({ email, onOpenDashboard }) {
  const [theme, toggleTheme] = useAdminTheme();
  const nextTheme = theme === "dark" ? "light" : "dark";

  return (
    <Card wide theme={theme}>
      <div className="dash-top">
        <AppBar />
        <div className="tools">
          <button className="tbtn with-icon" onClick={onOpenDashboard}>
            <Icon name="chart" size={15} />
            DASHBOARD
          </button>
          <button
            className="tbtn theme-btn"
            onClick={toggleTheme}
            aria-label={`Switch to ${nextTheme} mode`}
            title={`Switch to ${nextTheme} mode`}
          >
            <Icon name={theme === "dark" ? "sun" : "moon"} size={16} />
          </button>
          <button className="tbtn theme-btn" onClick={signOut} aria-label="Sign out" title="Sign out">
            <Icon name="logout" size={16} />
          </button>
        </div>
      </div>

      <div className="set-page">
        <header className="set-intro">
          <h2>Settings</h2>
          <p className="set-who">
            Signed in as <b>{email}</b>
            <span className="role-badge">
              <Icon name="shield" size={12} />
              ADMIN
            </span>
          </p>
        </header>

        <SettingsGroup title="DATA">
          <ClearDataSection />
        </SettingsGroup>
      </div>
    </Card>
  );
}

function SettingsGroup({ title, children }) {
  return (
    <section className="set-group" aria-label={title}>
      <h4 className="set-group-title">{title}</h4>
      {children}
    </section>
  );
}
