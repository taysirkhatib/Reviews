import { useRef } from "react";
import { SCENE } from "@shop/figures";
import { BRAND } from "../core/brand";
import { LOGIN } from "../core/routes";

// The small mark in the middle of the divider: BRAND.divider, or the shop's own drawing (SCENE.mark in its figures.js), drawn in
// the colour of the words. Colours come from palette.css.
const MARKS = {
  bean: (
    <>
      <ellipse className="mark-fill" cx="12" cy="12" rx="6" ry="9" transform="rotate(35 12 12)" />
      <path className="mark-line" d="M8 7c5 2 3 8 8 10" strokeWidth="1.4" fill="none" />
    </>
  ),
  dot: <circle className="mark-fill" cx="12" cy="12" r="4" />,
  star: <path className="mark-fill" d="M12 4l2.4 5 5.4.8-3.9 3.8.9 5.4L12 16.5 7.2 19l.9-5.4-3.9-3.8 5.4-.8z" />,
};

// Divider with a small mark. Secret: tap the mark 2 times within 2 seconds to open the owner login.
export default function Divider() {
  const taps = useRef([]);

  function handleTap() {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 2000), now];
    if (taps.current.length >= 2) {
      taps.current = [];
      window.location.hash = LOGIN;
    }
  }

  return (
    <div className="divider">
      <i />
      <span className="bean-secret" aria-hidden="true" onClick={handleTap}>
        {SCENE?.mark ? (
          <b className="own-mark" style={{ "--mark": `url("${SCENE.mark}")` }} />
        ) : (
          <svg width="26" height="26" viewBox="0 0 24 24">
            {MARKS[BRAND.divider] || MARKS.bean}
          </svg>
        )}
      </span>
      <i />
    </div>
  );
}
