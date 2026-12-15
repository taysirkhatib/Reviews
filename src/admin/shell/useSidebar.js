import { useCallback, useEffect, useState } from "react";
import { BRAND } from "../../config/brand";

const KEY = `${BRAND.id}_dash_menu`;

// The owner-area sidebar's state (dashboard and Settings share it).
// open: on computers, the full menu (true) or the folded icon strip (false, the default). Remembered on this device.
// drawer: on phones and narrow windows, the menu slid in over the page. Esc closes it; while it shows, the page
// behind it doesn't scroll.
export default function useSidebar() {
  const [open, setOpen] = useState(() => {
    try {
      return window.localStorage.getItem(KEY) === "open";
    } catch {
      return false;
    }
  });
  const [drawer, setDrawer] = useState(false);

  const toggle = useCallback(() => {
    setOpen((was) => {
      try {
        window.localStorage.setItem(KEY, was ? "closed" : "open");
      } catch {
        /* storage blocked: the choice just won't be remembered */
      }
      return !was;
    });
  }, []);
  const openDrawer = useCallback(() => setDrawer(true), []);
  const closeDrawer = useCallback(() => setDrawer(false), []);

  useEffect(() => {
    if (!drawer) return undefined;
    const onKey = (event) => event.key === "Escape" && setDrawer(false);
    // a window made wide again puts the menu back on the side
    const wide = window.matchMedia("(min-width: 901px)");
    const onWide = () => wide.matches && setDrawer(false);
    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
      document.body.style.overflow = before;
    };
  }, [drawer]);

  return { open, toggle, drawer, openDrawer, closeDrawer };
}
