import { useEffect, useRef } from "react";
import "./Modal.css";

// DASHBOARD POPUP (follow-up details, calendar day). Closes with ✕, Esc, or a tap outside the box.
// Pass a stable onClose (useCallback) so the popup keeps its focus while it re-renders.
export default function Modal({ title, onClose, children }) {
  const dialog = useRef(null);

  useEffect(() => {
    dialog.current?.focus();
    const onKey = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabIndex={-1} ref={dialog}>
        <div className="modal-head">
          <h3 id="modal-title">{title}</h3>
          <button className="tbtn modal-close" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}
