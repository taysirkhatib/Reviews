import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "../../ui/Icon";
import { pageZoom } from "../../ui/zoom";
import "./Pickers.css";

const PHONE = "(max-width: 600px)";
const GAP = 8; // between the button and its panel
const EDGE = 12; // keep this far from the screen edges

// A button that opens a floating panel (every picker in the owner area: branch, time, Show, Question, the
// branch of a new login). The panel is drawn on <body> (so sticky bars, cards and popups can't clip it),
// placed under the button and kept on screen; on phones it becomes a sheet from the bottom of the screen.
// Closes on Esc, a tap outside, or close().
//   align: "right" (panel's right edge under the button's), "left", or "auto" (the side with more room)
//   matchWidth: the panel is at least as wide as the button (form fields)
export function usePopover({ align = "right", matchWidth = false } = {}) {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState(null); // { top, left, minWidth, maxHeight, up } once measured
  const [sheet, setSheet] = useState(() => window.matchMedia(PHONE).matches);
  const button = useRef(null);
  const panel = useRef(null);

  const close = useCallback((refocus = true) => {
    setOpen(false);
    setPlace(null);
    if (refocus) button.current?.focus();
  }, []);
  const toggle = useCallback(() => (open ? close(false) : setOpen(true)), [open, close]);

  useEffect(() => {
    const media = window.matchMedia(PHONE);
    const onChange = () => setSheet(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  // place the panel under the button, inside the screen; above it when there isn't room below (a menu at the
  // bottom of the page), and scrolling inside itself if it fits neither way
  useLayoutEffect(() => {
    if (!open || sheet) return undefined;
    let frame = 0;
    const measure = () => {
      const rect = button.current?.getBoundingClientRect();
      const p = panel.current;
      if (!rect || !p) return;
      // the screen's numbers in the page's own (zoomed) pixels, which top / left use (src/ui/zoom.js)
      const z = pageZoom();
      const b = { left: rect.left / z, right: rect.right / z, top: rect.top / z, bottom: rect.bottom / z, width: rect.width / z };
      const screenW = window.innerWidth / z;
      const screenH = window.innerHeight / z;
      const minWidth = matchWidth ? b.width : undefined;
      const width = Math.max(p.offsetWidth, minWidth || 0);
      const side = align === "auto" ? (b.left + b.width / 2 < screenW / 2 ? "left" : "right") : align;
      const wanted = side === "left" ? b.left : b.right - width;
      const left = Math.min(Math.max(EDGE, wanted), screenW - width - EDGE);
      const height = p.scrollHeight;
      const below = screenH - b.bottom - GAP - EDGE;
      const above = b.top - GAP - EDGE;
      const up = height > below && above > below;
      const room = Math.max(0, up ? above : below);
      const shown = Math.min(height, room);
      setPlace({ top: up ? b.top - GAP - shown : b.bottom + GAP, left, minWidth, maxHeight: height > room ? room : undefined, up });
    };
    const onMove = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [open, sheet, align, matchWidth]);

  // Esc (only this panel: a popup around it stays open), or a tap outside both the button and the panel
  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (button.current?.contains(event.target) || panel.current?.contains(event.target)) return;
      close(false);
    };
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      close();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  return { open, toggle, close, button, panel, place, sheet };
}

// The button: icon, value, ▾.
//   active: it shows something other than the default (gold tint)
//   variant: "pill" (toolbars) or "field" (a full-width box in a form)
//   empty: nothing chosen yet (the value is a placeholder)
export function PickerButton({ pop, icon, label, value, active = false, variant = "pill", empty = false, ...rest }) {
  const cls = ["picker-btn", variant === "field" && "field", pop.open && "open", active && "active", empty && "empty"];
  return (
    <button
      type="button"
      ref={pop.button}
      className={cls.filter(Boolean).join(" ")}
      aria-haspopup="listbox"
      aria-expanded={pop.open}
      aria-label={`${label}: ${value}`}
      onClick={pop.toggle}
      {...rest}
    >
      {icon && <Icon name={icon} size={variant === "field" ? 16 : 15} />}
      <span className="picker-value">{value}</span>
      <span className="picker-caret" aria-hidden="true">
        <Icon name="chevronDown" size={14} />
      </span>
    </button>
  );
}

// The floating panel itself (render it only while pop.open).
export function PopoverPanel({ pop, title, className = "", children }) {
  let style;
  if (!pop.sheet) {
    const at = pop.place;
    style = at
      ? {
          top: at.top,
          left: at.left,
          minWidth: at.minWidth,
          ...(at.maxHeight !== undefined && { maxHeight: at.maxHeight, overflowY: "auto" }),
          ...(at.up && { transformOrigin: "bottom right" }),
        }
      : { visibility: "hidden" };
  }
  return createPortal(
    <div className={pop.sheet ? "dash-pop sheet" : "dash-pop"}>
      {pop.sheet && <div className="pop-scrim" onClick={() => pop.close(false)} />}
      <div ref={pop.panel} className={`pop-panel ${className}`} style={style} role="dialog" aria-label={title}>
        {pop.sheet && (
          <div className="pop-sheet-head">
            <span className="pop-grip" aria-hidden="true" />
            <b>{title}</b>
            <button type="button" className="pop-x" aria-label="Close" onClick={() => pop.close()}>
              ✕
            </button>
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body
  );
}

// One choice in a panel's list: [icon or status dot] · title (+ tag) / a small line · ✓ when chosen.
//   dot: "open" (green) | "closed" (grey), instead of an icon; tag: a small label after the title
//   disabled: shown but not choosable (hint says why)
export function PopOption({ selected, onPick, icon, dot, title, tag, tagTone, hint, disabled = false }) {
  const mark = icon || dot;
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      tabIndex={selected ? 0 : -1}
      disabled={disabled}
      className={["pop-opt", selected && "selected", !mark && "no-mark"].filter(Boolean).join(" ")}
      onClick={onPick}
    >
      {mark && (
        <span className="pop-opt-mark" aria-hidden="true">
          {icon ? <Icon name={icon} size={16} /> : <i className={`pop-dot ${dot}`} />}
        </span>
      )}
      <span className="pop-opt-text">
        <b>
          {title}
          {tag && <em className={tagTone === "muted" ? "pop-tag closed" : "pop-tag"}>{tag}</em>}
        </b>
        {hint && <small>{hint}</small>}
      </span>
      <span className="pop-check" aria-hidden="true">
        {selected && <Icon name="check" size={16} />}
      </span>
    </button>
  );
}

// Arrow keys move between a panel's options (elements with role="option"); Home / End jump to the ends.
export function onOptionKeys(event) {
  const keys = ["ArrowDown", "ArrowUp", "Home", "End"];
  if (!keys.includes(event.key)) return;
  const options = [...event.currentTarget.querySelectorAll('[role="option"]:not(:disabled)')];
  if (!options.length) return;
  event.preventDefault();
  const at = options.indexOf(document.activeElement);
  let next = 0;
  if (event.key === "End") next = options.length - 1;
  else if (event.key === "ArrowDown") next = at < 0 ? 0 : Math.min(options.length - 1, at + 1);
  else if (event.key === "ArrowUp") next = at < 0 ? options.length - 1 : Math.max(0, at - 1);
  options[next].focus();
}

// Focus the chosen option when a panel opens (or the first one if none is chosen).
export function useFocusChosen(pop) {
  useEffect(() => {
    if (!pop.open) return undefined;
    const frame = requestAnimationFrame(() => {
      const panel = pop.panel.current;
      (panel?.querySelector('[role="option"][aria-selected="true"]') || panel?.querySelector('[role="option"]'))?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [pop.open, pop.panel]);
}
