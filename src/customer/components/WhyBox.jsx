import { useEffect, useId, useRef, useState } from "react";
import Icon from "../../ui/Icon";
import { isOther, withOther } from "../../core/questions";
import { WORDS } from "@shop/language";
import { questionLabel } from "../lib/language";

// A choice as the customer reads it: its Arabic (reasonsAr) when the form is in Arabic, else the choice itself.
// The English choice is what gets saved either way.
function shown(question, choice, lang, words) {
  if (isOther(choice)) return words.other;
  if (lang !== "ar") return choice;
  return question.reasonsAr?.[question.reasons.indexOf(choice)] || choice;
}

// WHAT WAS WRONG? A box under a question rated low that has choices (`reasons` in tenants/<shop>/questions.js,
// changed in Settings > Questions): a one-choice dropdown that closes on a pick. Optional.
// The last choice is always "Other": it takes the customer to "Tell us more" with the keyboard open
// (onOther focuses that box straight from the tap, which phones need before they show the keyboard).
export default function WhyBox({ lang = "en", words = WORDS.en, question, reason, onReason, onOther }) {
  const [open, setOpen] = useState(false);
  const area = useRef(null);
  const list = useRef(null);
  const listId = useId();

  // While open: a tap outside or Escape closes it; the chosen (or first) choice takes the keyboard focus.
  useEffect(() => {
    if (!open) return undefined;
    const options = [...list.current.querySelectorAll("button")];
    (options.find((b) => b.getAttribute("aria-selected") === "true") || options[0])?.focus({ preventScroll: true });
    // the whole list on screen, "Other" included, even when the box sits low on a small phone
    list.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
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
    if (isOther(choice) && onOther) onOther();
    else area.current?.querySelector(".why-trigger")?.focus();
  }

  return (
    <div className="why-box">
      <p className="why-label">{words.whyLabel}</p>
      <div className="why-select" ref={area}>
        <button
          type="button"
          className={open ? "why-trigger open" : "why-trigger"}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-label={words.whyAbout(questionLabel(question, lang), reason && shown(question, reason, lang, words))}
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
          <span className={reason ? "why-value" : "why-value empty"}>{reason ? shown(question, reason, lang, words) : words.whyPick}</span>
          <svg className="why-chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 9l5-5 5 5M7 15l5 5 5-5" />
          </svg>
        </button>
        {open && (
          <div className="why-menu" role="listbox" id={listId} aria-label={words.whyLabel} ref={list} onKeyDown={moveFocus}>
            {withOther(question.reasons).map((choice) => (
              <button
                type="button"
                role="option"
                aria-selected={choice === reason}
                className="why-option"
                key={choice}
                onClick={() => choose(choice)}
              >
                {shown(question, choice, lang, words)}
                {choice === reason && <Icon name="check" size={16} />}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
