import { useEffect, useRef, useState } from "react";

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// NUMBER TICKER: counts from the last value shown (0 at first) up or down to `target` over `ms`.
// Shows the target at once for people who ask for less motion.
export default function useCountUp(target, ms = 900) {
  const [value, setValue] = useState(() => (reduceMotion() ? target : 0));
  const shown = useRef(value);

  useEffect(() => {
    if (reduceMotion() || !Number.isFinite(target)) {
      shown.current = target;
      setValue(target);
      return undefined;
    }
    const start = shown.current;
    const began = performance.now();
    let frame = 0;
    const step = (now) => {
      const t = Math.min(1, (now - began) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      shown.current = start + (target - start) * eased;
      setValue(shown.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);

  return value;
}
