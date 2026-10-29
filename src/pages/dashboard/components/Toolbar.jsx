import { useEffect, useRef, useState } from "react";
import Icon from "../../../shared/components/Icon";
import TimeFilter from "./TimeFilter";

// Top-right controls: theme, time filter (applies to every tab), refresh, export,
// and a ⋯ menu with the rarely used CLEAR DATA and SIGN OUT.
export default function Toolbar({
  theme,
  onToggleTheme,
  time,
  onTimeChange,
  onRefresh,
  onExport,
  onClear,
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
      <TimeFilter value={time} onChange={onTimeChange} />
      <button className="tbtn" onClick={onRefresh}>REFRESH</button>
      <button className="tbtn" onClick={onExport}>EXPORT CSV</button>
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
            <button role="menuitem" className="danger" onClick={pick(onClear)}>
              <Icon name="trash" size={16} />
              CLEAR DATA
            </button>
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
