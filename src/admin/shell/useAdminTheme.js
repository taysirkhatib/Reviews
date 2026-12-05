import { useEffect, useState } from "react";
import { BRAND } from "../../config/brand";

const KEY = `${BRAND.id}_dash_theme`;

// Owner-area theme (dashboard + settings): "dark" (default) or "light". Remembered on this device.
// Also tags <body> while the dashboard is open, so the page background can follow the theme.
export default function useAdminTheme() {
  const [theme, setTheme] = useState(() => {
    try {
      return window.localStorage.getItem(KEY) === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(KEY, theme);
    } catch {
      /* storage blocked: the theme just won't be remembered */
    }
    document.body.dataset.dashTheme = theme;
    return () => {
      delete document.body.dataset.dashTheme;
    };
  }, [theme]);

  const toggle = () => setTheme((current) => (current === "dark" ? "light" : "dark"));
  return [theme, toggle];
}
