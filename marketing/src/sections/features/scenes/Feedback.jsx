// FEEDBACK COLLECTION: the counter with the code to scan, and the guest's phone. The stars can be tapped.
import { useState } from "react";
import { Cup, Drawing, Paint, Shade } from "./parts.jsx";
import "./Feedback.css";
import { QR_CORNERS, QR_DOTS } from "../qr.js";
import Icon from "../../../ui/Icon.jsx";
import { PATHS } from "../../../ui/icons.js";

// The twelve stripes of the awning: every second one, from the first or from the second
const stripes = (first) => Array.from({ length: 6 }, (_, i) => `M${12 + (first + i * 2) * 48} 14h48v54a24 17 0 0 1-48 0z`).join("");

// [left, width, height, colour]
const JARS = [
  [192, 26, 28, "var(--wood-7)"],
  [224, 32, 36, "var(--brand-soft)"],
  [262, 26, 26, "var(--wood-8)"],
];

function Counter() {
  return (
    <Drawing width={620}>
      <Paint id="paint-inside" stops={[[0, "wood-2"], [1, "ink"]]} />
      <Shade x={300} y={377} rx={310} ry={13} />
      <rect x="34" y="60" width="532" height="250" fill="url(#paint-inside)" />
      <circle cx="256" cy="140" r="112" fill="url(#paint-glow)" opacity=".9" />
      <path d="M256 60V104" stroke="var(--night-deep)" strokeWidth="2.5" />
      <path d="M230 124a26 26 0 0 1 52 0z" fill="var(--copper)" />
      <rect x="60" y="196" width="260" height="7" fill="var(--wood-6)" />
      {JARS.map(([x, width, height, color]) => (
        <g key={x}>
          <rect x={x} y={196 - height} width={width} height={height} rx="4" fill={color} />
          <rect x={x + 3} y={190 - height} width={width - 6} height="7" rx="2" fill="var(--wood-4)" />
        </g>
      ))}
      <rect x="30" y="60" width="14" height="260" fill="var(--wood-4)" />
      <rect x="30" y="60" width="4" height="260" fill="var(--brand-light)" />
      <rect x="556" y="60" width="14" height="260" fill="var(--wood-2)" />
      <path d={stripes(0)} fill="var(--brand-light)" />
      <path d={stripes(1)} fill="var(--page)" />
      <rect x="12" y="14" width="576" height="16" fill="var(--white)" opacity=".16" />
      <rect x="12" y="52" width="576" height="16" fill="var(--ink)" opacity=".1" />
      <rect x="6" y="4" width="588" height="13" rx="4" fill="var(--wood-2)" />
      <rect x="6" y="4" width="588" height="4" rx="2" fill="var(--wood-6)" />
      <rect x="20" y="300" width="560" height="14" rx="3" fill="var(--brand-soft)" />
      <rect x="20" y="300" width="560" height="4" rx="2" fill="var(--peach-light)" />
      <rect x="30" y="314" width="540" height="56" fill="var(--brand)" />
      {[42, 176, 310, 444].map((x) => (
        <g key={x}>
          <rect x={x} y="324" width="118" height="36" rx="2" fill="var(--wood-4)" />
          <path d={`M${x} 360V324h118`} fill="none" stroke="var(--white)" strokeWidth="1.5" opacity=".18" />
        </g>
      ))}
      <rect x="30" y="364" width="540" height="6" fill="var(--wood-2)" />
      <Cup x={241} y={293} />
    </Drawing>
  );
}

export default function Feedback() {
  const [stars, setStars] = useState(2);
  return (
    <div className="scene scene-feedback">
      <div className="scene-art">
        <Counter />
      </div>
      <div className="scene-floor">
        <div className="qr-stand">
          <b>Rate your visit</b>
          <svg viewBox="0 0 21 21" aria-hidden="true">
            <path fillRule="evenodd" d={QR_CORNERS} />
            <path d={QR_DOTS} />
          </svg>
        </div>
        <div className="phone">
          <div className="phone-screen rate-page">
            <div className="rate-head">
              <i>
                <Icon name="coffee" size={18} />
              </i>
              <b>Sample Café</b>
              <span>
                EN | <span lang="ar">ع</span>
              </span>
            </div>
            <b className="rate-question">How was your coffee?</b>
            <div className="rate-stars" role="group" aria-label="Tap a star">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  aria-label={star === 1 ? "1 star" : `${star} stars`}
                  aria-pressed={star <= stars}
                  onClick={() => setStars(star)}
                >
                  <svg width="33" height="33" viewBox="0 0 24 24" aria-hidden="true">
                    <path d={PATHS.star} />
                  </svg>
                </button>
              ))}
            </div>
            <p aria-live="polite">{stars < 3 ? "What was wrong?" : "Thank you!"}</p>
            {stars < 3 ? (
              <div className="rate-reasons">
                <span className="on">Not hot enough</span>
                <span>Too slow</span>
                <span>Other</span>
              </div>
            ) : (
              <div className="rate-more">Tell us more</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
