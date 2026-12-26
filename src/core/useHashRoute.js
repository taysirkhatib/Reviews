import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { DASHBOARD, isSettings, routeOf } from "./routes";

// "dashboard" or "settings" for the owner area's two parts, else null.
const areaOf = (hash) => (isSettings(hash) ? "settings" : routeOf(hash).startsWith(DASHBOARD) ? "dashboard" : null);

// Going between the dashboard and Settings: the menu changes in place and the page fades across (a view
// transition, Chrome / Edge / Safari 18; others just switch). While it runs, <html data-area-switch> names the
// parts that move (src/admin/shell/admin.css) and stops the menu's own fade-in from replaying.
function switchArea(update) {
  const root = document.documentElement;
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return update();
  root.dataset.areaSwitch = "";
  const transition = document.startViewTransition(() => flushSync(update));
  transition.ready.catch(() => {}); // (cut short by the next one)
  transition.finished.finally(() => setTimeout(() => delete root.dataset.areaSwitch, 700));
}

// Returns the current URL hash ("" or "#/dashboard"…) and re-renders when it changes.
export default function useHashRoute() {
  const [hash, setHash] = useState(window.location.hash);

  useEffect(() => {
    let current = window.location.hash;
    const onChange = () => {
      const next = window.location.hash;
      const from = areaOf(current);
      const to = areaOf(next);
      current = next;
      // the switch runs a moment later: it shows the address of that moment, in case it changed again
      if (from && to && from !== to) switchArea(() => setHash(window.location.hash));
      else setHash(next);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  return hash;
}
