import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon";
import { zoomOf } from "./zoom";

// THE DROPDOWN: one choice, closes on a pick, opens above its button when there is no room under it.
// options: [[value, text], …]. Arrow keys, Home, End, Enter, Escape and typing the first letter work as in a real one.
const TALL = 330; // px

export default function Select({ value, options, onChange, disabled = false, id, label, ...rest }) {
  const button = useRef(null);
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(0); // the option the arrow keys are at
  const listId = useId();
  const chosen = options.findIndex(([v]) => String(v) === String(value));

  function show() {
    setOn(Math.max(0, chosen));
    setOpen(true);
  }
  function choose(i) {
    setOpen(false);
    if (i !== chosen) onChange(options[i][0]);
  }
  const spaced = useRef(false); // some browsers click a button when the space bar comes up again
  function onKeyDown(event) {
    const { key } = event;
    if (!open) {
      if (key === "ArrowDown" || key === "ArrowUp") {
        event.preventDefault();
        show();
      }
      return;
    }
    const last = options.length - 1;
    const to = { ArrowDown: Math.min(last, on + 1), ArrowUp: Math.max(0, on - 1), Home: 0, End: last }[key];
    if (to !== undefined) {
      event.preventDefault();
      setOn(to);
    } else if (key === "Enter" || key === " ") {
      event.preventDefault();
      spaced.current = key === " ";
      choose(on);
    } else if (key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    } else if (key === "Tab") {
      setOpen(false);
    } else if (key.length === 1) {
      const after = options.map((_, i) => (on + 1 + i) % options.length);
      const found = after.find((i) => String(options[i][1]).toLowerCase().startsWith(key.toLowerCase()));
      if (found !== undefined) setOn(found);
    }
  }

  return (
    <>
      <button
        {...rest}
        ref={button}
        type="button"
        className="sel"
        id={id}
        disabled={disabled}
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${on}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onKeyUp={(event) => {
          if (event.key === " " && spaced.current) event.preventDefault();
          spaced.current = false;
        }}
      >
        <span>{options[chosen]?.[1] ?? ""}</span>
        <Icon name="down" size={15} />
      </button>
      {open && (
        <List id={listId} button={button.current} options={options} chosen={chosen} on={on} setOn={setOn} choose={choose} close={() => setOpen(false)} />
      )}
    </>
  );
}

function List({ id, button, options, chosen, on, setOn, choose, close }) {
  const list = useRef(null);

  // under the button, or above it; its height ends before the window does
  useLayoutEffect(() => {
    const el = list.current;
    el.style.minWidth = `${button.offsetWidth}px`;
    el.showPopover?.();
    const zoom = zoomOf(button);
    const box = button.getBoundingClientRect();
    const [under, over] = [window.innerHeight - box.bottom - 14, box.top - 14];
    const up = under < Math.min(el.offsetHeight * zoom, TALL) && over > under;
    Object.assign(el.style, {
      left: `${Math.max(8, Math.min(box.left, window.innerWidth - el.offsetWidth * zoom - 8)) / zoom}px`,
      top: up ? "auto" : `${(box.bottom + 5) / zoom}px`,
      bottom: up ? `${(window.innerHeight - box.top + 5) / zoom}px` : "auto",
      maxHeight: `${Math.min(TALL, up ? over : under) / zoom}px`,
    });
  }, [button]);

  useLayoutEffect(() => {
    list.current.children[on]?.scrollIntoView({ block: "nearest" });
  }, [on]);

  useEffect(() => {
    const outside = (event) => {
      if (!list.current.contains(event.target) && !button.contains(event.target)) close();
    };
    const moved = (event) => event.target !== list.current && close();
    document.addEventListener("pointerdown", outside);
    window.addEventListener("scroll", moved, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("scroll", moved, true);
      window.removeEventListener("resize", close);
    };
  });

  return createPortal(
    <div id={id} ref={list} className="pick" popover="manual" role="listbox" aria-label="Choices">
      {options.map(([v, text], i) => (
        <div
          key={v}
          id={`${id}-${i}`}
          role="option"
          aria-selected={i === chosen}
          className={i === on ? "on" : undefined}
          onPointerMove={() => i !== on && setOn(i)}
          onClick={() => choose(i)}
        >
          <span>{text}</span>
          {i === chosen && <Icon name="check" size={15} />}
        </div>
      ))}
    </div>,
    button.closest("dialog") || document.body // what is outside an open pop-up can't be clicked
  );
}
