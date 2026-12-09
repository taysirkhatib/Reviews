import { useEffect, useRef, useState } from "react";
import Icon from "../../../ui/Icon";
import BranchFilter from "./BranchFilter";
import ThemeToggle, { centerOf, switchThemeFrom } from "./ThemeToggle";
import TimeFilter from "./TimeFilter";

const ROLE_TEXT = { owner: "Owner", admin: "Admin", branch: "Branch" };

// "OW" for owner@example.com
const initialsOf = (email = "") => (email.split("@")[0].replace(/[^a-z0-9]/gi, "").slice(0, 2) || "?").toUpperCase();

// Top-right controls: light / dark, branch picker (several branches only), time filter (both apply to every
// tab), and a ⋯ menu: who is signed in, Settings (admins only), Light / Dark mode and Sign out.
// account: { email, role, scope } of the person signed in (scope: "All branches" or their branch's name).
// branchStats: Map(branch id → { count, avg }) in the chosen time, for the branch picker; may be empty.
export default function Toolbar({
  theme,
  onToggleTheme,
  time,
  onTimeChange,
  branches,
  branch,
  branchStats,
  onBranchChange,
  onOpenSettings,
  onSignOut,
  account,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useRef(null);
  const moreButton = useRef(null);
  const nextTheme = theme === "dark" ? "light" : "dark";

  // close the menu on a click outside it or on Esc; S and T are shortcuts while it is open
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointer = (event) => !menu.current.contains(event.target) && setMenuOpen(false);
    const onKey = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        moreButton.current?.focus();
      } else if (event.key.toLowerCase() === "s" && onOpenSettings) {
        setMenuOpen(false);
        onOpenSettings();
      } else if (event.key.toLowerCase() === "t") {
        setMenuOpen(false);
        switchThemeFrom(...centerOf(moreButton.current), onToggleTheme);
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    const frame = requestAnimationFrame(() => menu.current?.querySelector('[role="menuitem"]')?.focus());
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen, onOpenSettings, onToggleTheme]);

  const pick = (action) => () => {
    setMenuOpen(false);
    action();
  };

  // ↑ / ↓ between the menu's items
  function onMenuKeys(event) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const items = [...event.currentTarget.querySelectorAll('[role="menuitem"]')];
    const at = items.indexOf(document.activeElement);
    items[(at + step + items.length) % items.length]?.focus();
  }

  return (
    <div className="tools">
      <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      {branches && <BranchFilter branches={branches} value={branch} stats={branchStats} onChange={onBranchChange} />}
      <TimeFilter value={time} onChange={onTimeChange} />
      <div className="more-menu" ref={menu}>
        <button
          ref={moreButton}
          className="tbtn theme-btn"
          aria-label="More actions"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Icon name="more" size={16} />
        </button>
        {menuOpen && (
          <div className="menu" role="menu" aria-label="More actions" onKeyDown={onMenuKeys}>
            {account?.email && (
              <div className="menu-who">
                <span className="menu-avatar" aria-hidden="true">{initialsOf(account.email)}</span>
                <span className="menu-who-text">
                  <b>{account.email}</b>
                  <small>
                    {ROLE_TEXT[account.role] || "Signed in"}
                    {account.scope && ` · ${account.scope}`}
                  </small>
                </span>
              </div>
            )}
            {onOpenSettings && (
              <button role="menuitem" onClick={pick(onOpenSettings)}>
                <Icon name="settings" size={16} />
                <span>Settings</span>
                <kbd>S</kbd>
              </button>
            )}
            <button
              role="menuitem"
              onClick={() => {
                setMenuOpen(false);
                switchThemeFrom(...centerOf(moreButton.current), onToggleTheme);
              }}
            >
              <Icon name={nextTheme === "light" ? "sun" : "moon"} size={16} />
              <span>{nextTheme === "light" ? "Light mode" : "Dark mode"}</span>
              <kbd>T</kbd>
            </button>
            <div className="menu-sep" role="separator" />
            <button role="menuitem" className="danger" onClick={pick(onSignOut)}>
              <Icon name="logout" size={16} />
              <span>Sign out</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
