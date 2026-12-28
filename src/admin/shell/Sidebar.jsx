import { BRAND } from "../../core/brand";
import { langOf, nameProps } from "../../core/look";
import { publicUrl } from "../../core/publicUrl";
import { TABLES } from "../../core/tables";
import Icon from "../../ui/Icon";
import "./Sidebar.css";

// [address, label in the menu, page title, icon, roles that see it (every role when left out)]
export const TABS = [
  ["overview", "OVERVIEW", "Overview", "grid"],
  ["tables", "TABLES", "Tables", "table"],
  ["reviews", "REVIEWS", "Reviews", "list"],
  ["followup", "FOLLOW-UP", "Follow-up", "phone"],
  ["customers", "CUSTOMERS", "Customers", "users"],
  ["calendar", "CALENDAR", "Calendar", "calendar"],
  ["branches", "BRANCHES", "Branches", "store", ["owner"]],
  ["ai", "AI REPORTS", "AI reports", "sparkle"],
];

// The tabs an account sees: by its role (a branch's manager doesn't get BRANCHES), or a custom login's own pages. TABLES only
// while super admin has it on.
export const tabsFor = ({ role, pages }) =>
  TABS.filter(([key, , , , roles]) => (pages ? pages.includes(key) : !roles || roles.includes(role)) && (key !== "tables" || TABLES.on));

const ROLE_TEXT = { owner: "Owner", branch: "Manager" };

// "OW" for owner@example.com
const initialsOf = (username = "") => (username.split("@")[0].replace(/[^a-z0-9]/gi, "").slice(0, 2) || "?").toUpperCase();

// SIDEBAR: the owner area's menu on the left (dashboard and Settings). The company name, the tabs (customers still to call as a badge on
// FOLLOW-UP), Settings (owners only) and who is signed in, with Sign out.
// Computers: open (248px, with words) or folded to a 72px strip of icons that show their names on hover (the
// company name then shows in the page header);
// `open` / onToggle, remembered by the dashboard. Phones and narrow windows: hidden, and slides in over the page
// from the ☰ button (drawer / onCloseDrawer), always with words.
// view: the dashboard tab shown.
// menu (Settings only): the menu becomes Settings' own: its sections in groups, and the button at the bottom
// turns from SETTINGS into DASHBOARD (it goes back to the dashboard: menu.onBack, null for a login without one); { groups: [{ title, items: [[key, label, icon, count]] }] }; view is then the section shown and onChange
// opens another.
// ↑ / ↓ move between the tabs.
export default function Sidebar({ view, onChange, pending, open, onToggle, drawer, onCloseDrawer, onOpenSettings, account, onSignOut, menu }) {
  const tabs = menu ? menu.groups.flatMap((group) => group.items) : tabsFor(account);
  const at = tabs.findIndex(([key]) => key === view);
  const index = Math.max(0, at);
  const role = ROLE_TEXT[account?.role] || account?.title || "Signed in";
  const scope = account?.scope || "";

  function onKeyDown(event) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (index + step + tabs.length) % tabs.length;
    onChange(tabs[next][0]);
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
                <b className="side-name" {...nameProps(BRAND.name)}>
                  {BRAND.name}
                  {BRAND.mark && <sup>{BRAND.mark}</sup>}
                </b>
              )}
              {BRAND.subtitle && <small lang={langOf(BRAND.subtitle)}>{BRAND.subtitle}</small>}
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
          {menu && (
            <p className="side-section">
              <Icon name="settings" size={14} />
              <span className="side-lbl">SETTINGS</span>
            </p>
          )}
          <nav
            className={menu ? "side-nav side-nav-groups" : "side-nav"}
            role="tablist"
            aria-orientation="vertical"
            aria-label={menu ? "Settings" : "Dashboard"}
            onKeyDown={onKeyDown}
          >
            {(menu ? menu.groups : [{ title: "", items: tabs }]).map((group) => (
              <div className="side-group" key={group.title || "tabs"} role="presentation">
                {group.title && (
                  <span className="side-group-title" role="presentation">
                    {group.title}
                  </span>
                )}
                {group.items.map(([key, label, page, icon, count]) => {
                  const on = view === key;
                  const badge = key === "followup" && pending > 0 ? pending : 0;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      className="side-item side-tab"
                      aria-selected={on}
                      aria-label={menu ? (count != null ? `${page}, ${count}` : page) : undefined}
                      tabIndex={on || (at < 0 && key === tabs[0][0]) ? 0 : -1}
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
                      {/* only Settings' items have a count (a dashboard tab keeps its roles in that place) */}
                      {menu && count != null && <span className="side-count">{count}</span>}
                      <span className="side-tip" aria-hidden="true">
                        {label}
                        {badge > 0 && ` · ${badge}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
          {(onOpenSettings || menu?.onBack) && <div className="side-rule low" />}
          {/* the dashboard shows SETTINGS here; Settings shows DASHBOARD, to go back */}
          {(onOpenSettings || menu?.onBack) && (
            <button
              type="button"
              className="side-item side-link"
              title={menu ? "Back to the dashboard" : undefined}
              onClick={menu ? menu.onBack : onOpenSettings}
            >
              <span className="side-ico">
                <Icon name={menu ? "grid" : "settings"} size={17} />
              </span>
              <span className="side-lbl">{menu ? "DASHBOARD" : "SETTINGS"}</span>
              <span className="side-tip" aria-hidden="true">
                {menu ? "DASHBOARD" : "SETTINGS"}
              </span>
            </button>
          )}

          <div className="side-account">
            <span className="side-avatar side-item" title={account?.username || undefined}>
              {initialsOf(account?.username)}
              <span className="side-tip" aria-hidden="true">
                {[role, scope].filter(Boolean).join(" · ").toUpperCase()}
              </span>
            </span>
            <span className="side-who side-full" title={account?.username || undefined}>
              <b>{role}</b>
              <small>{scope || account?.username}</small>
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
