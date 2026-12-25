import { useEffect, useState } from "react";

// Visitors who asked their computer or phone for less motion get a still page.
export const prefersCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Goes from 0 to 1 once, fast then slow: as soon as the page opens or, with a ref, when that part comes into view.
// It is 1 in the built HTML and for calm visitors, so the real numbers are always there.
export function useCountUp(ms, ref) {
  const [progress, setProgress] = useState(1);

  useEffect(() => {
    if (prefersCalm()) return undefined;
    let frame;
    let start;
    const step = (now) => {
      start ??= now;
      const part = Math.min(1, (now - start) / ms);
      setProgress(1 - (1 - part) ** 3);
      if (part < 1) frame = requestAnimationFrame(step);
    };
    const run = () => {
      frame = requestAnimationFrame(step);
    };
    if (!ref) {
      run();
      return () => cancelAnimationFrame(frame);
    }
    setProgress(0);
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watcher.disconnect();
        run();
      },
      { threshold: 0.3 },
    );
    watcher.observe(ref.current);
    return () => {
      watcher.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [ms, ref]);

  return progress;
}
