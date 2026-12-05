import { useEffect, useState } from "react";

// Watches the page scroll for the dashboard's sticky bar and "↑ top" button.
// head: the element whose disappearance shows the bar (the tab row). barHeight: the sticky bar's height,
// so the bar appears exactly when the tab row slides under it.
// Returns [pastHead, farDown]: the tab row has scrolled away / the page is more than a screen down.
export default function useScrollState(head, barHeight) {
  const [pastHead, setPastHead] = useState(false);
  const [farDown, setFarDown] = useState(false);

  useEffect(() => {
    if (!head) return undefined;
    const observer = new IntersectionObserver(([entry]) => setPastHead(!entry.isIntersecting), {
      rootMargin: `-${barHeight}px 0px 0px 0px`,
    });
    observer.observe(head);
    const onScroll = () => setFarDown(window.scrollY > window.innerHeight);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [head, barHeight]);

  return [pastHead, farDown];
}

// Smooth scroll to the top (instant when the device asks for reduced motion).
export function scrollToTop() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
}
