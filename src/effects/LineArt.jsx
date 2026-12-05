import { useLayoutEffect, useRef, useState } from "react";
import { LINE_ART } from "./lines";
import "./LineArt.css";

// The chosen background lines (src/effects/lines.js), behind everything else in the card it sits in (the card
// needs `position: relative; isolation: isolate`, see LineArt.css). It measures the card and redraws when the
// card's size changes, so the arches stay in the corners on any screen.
// `size` = [w, h] draws at a fixed size instead, scaled to fit (the small pictures in Settings).
export default function LineArt({ design, strength = 0.65, size = null }) {
  const ref = useRef(null);
  const [box, setBox] = useState(size || [0, 0]);

  useLayoutEffect(() => {
    if (size || !ref.current) return undefined;
    const el = ref.current;
    const measure = () => {
      const w = Math.round(el.clientWidth);
      const h = Math.round(el.clientHeight);
      setBox((old) => (old[0] === w && old[1] === h ? old : [w, h]));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [size]);

  const art = LINE_ART[design];
  if (!art) return null;
  const [w, h] = size || box;

  return (
    <div ref={ref} className="line-art" aria-hidden="true" style={{ opacity: strength }}>
      {w > 0 && h > 0 && (
        <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" fill="none" stroke="currentColor">
          {art.draw(w, h).map(([d, opacity], i) => (
            <path key={i} d={d} opacity={opacity} />
          ))}
        </svg>
      )}
    </div>
  );
}
