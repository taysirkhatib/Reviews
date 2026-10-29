import { useRef } from "react";

// Coffee-bean divider. Secret: tap the bean 2 times within 2 seconds to open the owner login.
export default function Divider() {
  const taps = useRef([]);

  function handleTap() {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 2000), now];
    if (taps.current.length >= 2) {
      taps.current = [];
      window.location.hash = "#/admin";
    }
  }

  return (
    <div className="divider">
      <i />
      <span className="bean-secret" aria-hidden="true" onClick={handleTap}>
        <svg width="26" height="26" viewBox="0 0 24 24">
          <ellipse cx="12" cy="12" rx="6" ry="9" transform="rotate(35 12 12)" fill="#c2a47a" />
          <path d="M8 7c5 2 3 8 8 10" stroke="#0d0c0b" strokeWidth="1.4" fill="none" />
        </svg>
      </span>
      <i />
    </div>
  );
}
