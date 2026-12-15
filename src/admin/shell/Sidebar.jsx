import { BRAND } from "../../config/brand";
import { publicUrl } from "../../core/publicUrl";
import Icon from "../../ui/Icon";
import "./Sidebar.css";

// [address, label in the menu, page title, icon]
export const TABS = [
  ["overview", "OVERVIEW", "Overview", "grid"],
  ["reviews", "REVIEWS", "Reviews", "list"],
  ["followup", "FOLLOW-UP", "Follow-up", "phone"],
  ["feedback", "FEEDBACK", "Feedback", "comments"],
  ["calendar", "CALENDAR", "Calendar", "calendar"],
];

const ROLE_TEXT = { owner: "Owner", admin: "Admin", branch: "Branch" };

// "OW" for owner@example.com
const initialsOf = (email = "") => (email.split("@")[0].replace(/[^a-z0-9]/gi, "").slice(0, 2) || "?").toUpperCase();

// SIDEBAR: the owner area's menu on the left (dashboard and Settings). The company name, the five tabs (customers still to call as a badge on
// FOLLOW-UP), Settings (admins only) and who is signed in, with Sign out.
// Computers: open (248px, with words) or folded to a 72px strip of icons that show their names on hover (the
// company name then shows in the page header);
// `open` / onToggle, remembered by the dashboard. Phones and narrow windows: hidden, and slides in over the page
// from the ☰ button (drawer / onCloseDrawer), always with words.
// view: the dashboard tab shown, or "settings" on the Settings page (Settings lit, no tab chosen).
// ↑ / ↓ move between the tabs.
export default function Sidebar({ view, onChange, pending, open, onToggle, drawer, onCloseDrawer, onOpenSettings, account, onSignOut }) {
  const at = TABS.findIndex(([key]) => key === view);
  const index = Math.max(0, at);
  const role = ROLE_TEXT[account?.role] || "Signed in";
  const scope = account?.scope || "";

  function onKeyDown(event) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + TABS.length) % TABS.length;
    onChange(TABS[next][0]);
    event.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus();
  }

  return (
    <>
      <div className={drawer ? "side-backdrop show" : "side-backdrop"} onClick={onCloseDrawer} aria-hidden="true" />
      <aside className={`dash-side ${open ? "open" : "closed"}${drawer ? " drawer" : ""}`} aria-label="Dashboard menu">
        <div className="side-scroll">
          {/* open: name + fold button */}
          <div className="side-head side-full">
            <div className="side-brand">
              {BRAND.logo ? (
                <img className="side-logo" src={publicUrl(BRAND.logo)} alt={BRAND.name} />
              ) : (
                <b className="side-name">
                  {BRAND.name}
                  {BRAND.mark && <sup>{BRAND.mark}</sup>}
                </b>
              )}
              {BRAND.subtitle && <small>{BRAND.subtitle}</small>}
            </div>
            <button type="button" className="side-btn side-fold" aria-label="Fold the menu" aria-expanded="true" onClick={onToggle}>
              <Icon name="sidebarClose" size={17} />
            </button>
            <button type="button" className="side-btn side-x" aria-label="Close menu" onClick={onCloseDrawer}>
              <Icon name="close" size={17} />
            </button>
          </div>
          {/* folded: the open button */}
          <div className="side-head side-mini">
            <button type="button" className="side-btn side-item" aria-label="Open the menu" aria-expanded="false" onClick={onToggle}>
              <Icon name="sidebarOpen" size={17} />
              <span className="side-tip">OPEN MENU</span>
            </button>
          </div>

          <div className="side-rule" />
          <nav className="side-nav" role="tablist" aria-orientation="vertical" aria-label="Dashboard" onKeyDown={onKeyDown}>
            {TABS.map(([key, label, , icon]) => {
              const on = view === key;
              const badge = key === "followup" && pending > 0 ? pending : 0;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  className="side-item side-tab"
                  aria-selected={on}
                  tabIndex={on || (at < 0 && key === TABS[0][0]) ? 0 : -1}
                  onClick={() => onChange(key)}
                >
                  <span className="side-ico">
                    <Icon name={icon} size={17} />
                    {badge > 0 && (
                      <span className="side-dot" aria-hidden="true">
                        {badge}
                      </span>
                    )}
                  </span>
                  <span className="side-lbl">{label}</span>
                  {badge > 0 && (
                    <span className="side-badge" aria-label={`${badge} to call`}>
                      {badge}
                    </span>
                  )}
                  <span className="side-tip" aria-hidden="true">
                    {label}
                    {badge > 0 && ` · ${badge}`}
                  </span>
                </button>
              );
            })}
          </nav>
          <div className="side-rule low" />
          {onOpenSettings && (
            <button
              type="button"
              className="side-item side-link"
              aria-current={view === "settings" ? "page" : undefined}
              onClick={onOpenSettings}
            >
              <span className="side-ico">
                <Icon name="settings" size={17} />
              </span>
              <span className="side-lbl">SETTINGS</span>
              <span className="side-tip" aria-hidden="true">
                SETTINGS
              </span>
            </button>
          )}

          <div className="side-account">
            <span className="side-avatar side-item" title={account?.email || undefined}>
              {initialsOf(account?.email)}
              <span className="side-tip" aria-hidden="true">
                {[role, scope].filter(Boolean).join(" · ").toUpperCase()}
              </span>
            </span>
            <span className="side-who side-full" title={account?.email || undefined}>
              <b>{role}</b>
              <small>{scope || account?.email}</small>
            </span>
            <button type="button" className="side-btn side-out side-item" aria-label="Sign out" onClick={onSignOut}>
              <Icon name="logout" size={15} />
              <span className="side-tip" aria-hidden="true">
                SIGN OUT
              </span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
