import { useEffect, useId, useRef, useState } from "react";
import Icon from "../../ui/Icon";
import { BRAND } from "../../config/brand";
import { ORDER_MAX } from "../../core/questions";
import CharLimit from "./CharLimit";

// WHAT WAS WRONG? A box under a question rated low that has choices (`reasons` in config/questions.js,
// changed in Settings > Questions): a one-choice dropdown that closes on a pick, and, in the first such box
// only (askOrder), "What was your order?". Both are optional.
export default function WhyBox({ question, reason, onReason, askOrder, order, onOrder }) {
  const [open, setOpen] = useState(false);
  const area = useRef(null);
  const list = useRef(null);
  const listId = useId();
  const orderNoteId = useId();

  // While open: a tap outside or Escape closes it; the chosen (or first) choice takes the keyboard focus.
  useEffect(() => {
    if (!open) return undefined;
    const options = [...list.current.querySelectorAll("button")];
    (options.find((b) => b.getAttribute("aria-selected") === "true") || options[0])?.focus();
    const outside = (event) => {
      if (!area.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        area.current?.querySelector(".why-trigger")?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  // ↑ / ↓ move between the choices
  function moveFocus(event) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const options = [...list.current.querySelectorAll("button")];
    const at = options.indexOf(document.activeElement);
    const next = (at + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
    options[next].focus();
  }

  function choose(choice) {
    onReason(choice);
    setOpen(false);
    area.current?.querySelector(".why-trigger")?.focus();
  }

  return (
    <div className="why-box">
      <p className="why-label">What was wrong?</p>
      <div className="why-select" ref={area}>
        <button
          type="button"
          className={open ? "why-trigger open" : "why-trigger"}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-label={`What was wrong with ${question.label}: ${reason || "nothing chosen"}`}
          onClick={() => setOpen((o) => !o)}
        >
          <span className={reason ? "why-mark on" : "why-mark"} aria-hidden="true">
            {reason ? (
              <Icon name="check" size={16} />
            ) : (
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.4M12 16.5h.01" />
              </svg>
            )}
          </span>
          <span className={reason ? "why-value" : "why-value empty"}>{reason || "Choose one"}</span>
          <svg className="why-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 9l5-5 5 5M7 15l5 5 5-5" />
          </svg>
        </button>
        {open && (
          <div className="why-menu" role="listbox" id={listId} aria-label="What was wrong?" ref={list} onKeyDown={moveFocus}>
            {question.reasons.map((choice) => (
              <button
                type="button"
                role="option"
                aria-selected={choice === reason}
                className="why-option"
                key={choice}
                onClick={() => choose(choice)}
              >
                {choice}
                {choice === reason && <Icon name="check" size={16} />}
              </button>
            ))}
          </div>
        )}
      </div>

      {askOrder && (
        <>
          <p className="why-label order">What was your order?</p>
          <div className="field">
            <Icon name="bag" />
            <input
              type="text"
              maxLength={ORDER_MAX}
              placeholder={BRAND.orderExample || "What you ordered"}
              aria-label="What was your order?"
              aria-describedby={order.length >= ORDER_MAX ? orderNoteId : undefined}
              value={order}
              onChange={(event) => onOrder(event.target.value)}
            />
          </div>
          <CharLimit id={orderNoteId} value={order} max={ORDER_MAX} />
        </>
      )}
    </div>
  );
}
