import { useEffect, useState } from "react";
import { BRAND } from "../../core/brand";

const KEY = `${BRAND.id}_dash_theme`;

// Owner-area theme (dashboard + settings): "dark" or "light". Starts as the shop's look is (BRAND.theme); a choice is
// remembered on this device. Also tags <body> while the dashboard is open, so the page background can follow the theme.
export default function useAdminTheme() {
  const [theme, setTheme] = useState(() => {
    try {
      const chosen = window.localStorage.getItem(KEY);
      return ["dark", "light"].includes(chosen) ? chosen : BRAND.theme;
    } catch {
      return BRAND.theme;
    }
  });

  useEffect(() => {
    document.body.dataset.dashTheme = theme;
    return () => {
      delete document.body.dataset.dashTheme;
    };
  }, [theme]);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      /* storage blocked: the theme just won't be remembered */
    }
  }
  return [theme, toggle];
}
