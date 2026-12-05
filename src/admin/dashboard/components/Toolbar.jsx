import { useEffect, useRef, useState } from "react";
import Icon from "../../../ui/Icon";
import BranchFilter from "./BranchFilter";
import TimeFilter from "./TimeFilter";

// Top-right controls: theme, branch picker (several branches only), time filter (both apply to every tab),
// and a ⋯ menu with SETTINGS (admins only;
// Clear Data lives there) and SIGN OUT. The dashboard updates by itself; the exports live in the Reviews tab.
export default function Toolbar({
  theme,
  onToggleTheme,
  time,
  onTimeChange,
  branches,
  branch,
  onBranchChange,
  onOpenSettings,
  onSignOut,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useRef(null);
  const nextTheme = theme === "dark" ? "light" : "dark";

  // close the menu on a click outside it or on Esc
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointer = (event) => !menu.current.contains(event.target) && setMenuOpen(false);
    const onKey = (event) => event.key === "Escape" && setMenuOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const pick = (action) => () => {
    setMenuOpen(false);
    action();
  };

  return (
    <div className="tools">
      <button
        className="tbtn theme-btn"
        onClick={onToggleTheme}
        aria-label={`Switch to ${nextTheme} mode`}
        title={`Switch to ${nextTheme} mode`}
      >
        <Icon name={theme === "dark" ? "sun" : "moon"} size={16} />
      </button>
      {branches && <BranchFilter branches={branches} value={branch} onChange={onBranchChange} />}
      <TimeFilter value={time} onChange={onTimeChange} />
      <div className="more-menu" ref={menu}>
        <button
          className="tbtn theme-btn"
          aria-label="More actions"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Icon name="more" size={16} />
        </button>
        {menuOpen && (
          <div className="menu" role="menu">
            {onOpenSettings && (
              <button role="menuitem" onClick={pick(onOpenSettings)}>
                <Icon name="settings" size={16} />
                SETTINGS
              </button>
            )}
            <button role="menuitem" onClick={pick(onSignOut)}>
              <Icon name="logout" size={16} />
              SIGN OUT
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
