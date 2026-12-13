import { useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { LINE_ART } from "./lines";
import "./LineArt.css";

// Background lines (src/effects/lines.js): a design by its id, or any drawing passed as `art`, behind everything
// else in the card it sits in (the card needs the .lined class, see LineArt.css). It measures the card and redraws
// when the card's size changes, so the arches stay in the corners on any screen. The redraw happens before the
// browser paints the grown card (flushSync): otherwise, for a frame or more, the old drawing is squeezed into the
// new size and the lines jump, with empty gaps (e.g. when a low rating opens the extra boxes on the rating page).
// `size` = [w, h] draws at a fixed size instead, scaled to fit (the small pictures in Settings).
// `className` is added to the layer (e.g. "on-dash" for the dashboard's colour).
export default function LineArt({ design, art = LINE_ART[design], strength = 0.65, size = null, className = "" }) {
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
    // its callback runs after layout and before paint: drawing right there shows the new lines in the same frame
    const observer = new ResizeObserver(() => flushSync(measure));
    observer.observe(el);
    return () => observer.disconnect();
  }, [size]);

  if (!art) return null;
  const [w, h] = size || box;

  return (
    <div ref={ref} className={className ? `line-art ${className}` : "line-art"} aria-hidden="true" style={{ opacity: strength }}>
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
