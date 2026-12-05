import { useEffect, useRef } from "react";
import "./Modal.css";

// POPUP for the owner area (follow-up details, calendar day, the settings forms). Closes with ✕, Esc, or a
// tap outside the box. Pass a stable onClose (useCallback) so the popup keeps its focus while it re-renders.
// wide: a roomier box (forms with several steps).
export default function Modal({ title, onClose, wide = false, children }) {
  const dialog = useRef(null);

  useEffect(() => {
    dialog.current?.focus();
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className={wide ? "modal wide" : "modal"} role="dialog" aria-modal="true" aria-labelledby="modal-title" tabIndex={-1} ref={dialog}>
        <div className="modal-head">
          <h3 id="modal-title">{title}</h3>
          <button className="tbtn modal-close" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
