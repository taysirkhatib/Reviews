import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getFloor, saveFloor } from "../../../../core/floors";
import { DASHBOARD as ERRORS, saveErrorText } from "../../../../errors";
import { ITEMS_MAX, newFloor, readFloor, sizeOf, tablesOf } from "../../../../floor/floor";
import { FloorFrame } from "../../../../floor/FloorScene";
import { drawFloor } from "../../../../floor/scene";
import Icon from "../../../../ui/Icon";
import Modal from "../../../shell/Modal";
import * as edit from "./floorEdit";
import Inspector from "./Inspector";
import QrCards from "./QrCards";
import { keepFloor } from "./useLiveTables";

const KEPT_STEPS = 80; // how far back Undo goes
const TOOLS = [
  ["TABLES", [
    ["round", "Round", <><circle cx="20" cy="20" r="9" /><path d="M9 14a13 13 0 0 1 5-5M26 9a13 13 0 0 1 5 5M31 26a13 13 0 0 1-5 5M14 31a13 13 0 0 1-5-5" /></>],
    ["square", "Square", <><rect x="12" y="12" width="16" height="16" rx="3" /><path d="M15 7h10M15 33h10M7 15v10M33 15v10" /></>],
    ["long", "Long", <><rect x="6" y="14" width="28" height="12" rx="3" /><path d="M8 9h6M17 9h6M26 9h6M8 31h6M17 31h6M26 31h6" /></>],
  ]],
  ["YOUR SHOP", [
    ["wall", "Draw a wall", <><path d="M7 31L31 9" strokeWidth="4" /><path d="M5 33l4-4M29 11l4-4" /></>],
    ["counter", "Counter", <><rect x="6" y="13" width="28" height="14" rx="3" /><path d="M10 17h20" /></>],
    ["sofa", "Sofa", <path d="M7 28V16a3 3 0 0 1 3-3h20a3 3 0 0 1 3 3v12zM7 21h26M20 21v7" />],
    ["door", "Door", <path d="M8 32V8M8 32h24M8 8a24 24 0 0 1 24 24" />],
    ["window", "Window", <path d="M5 16h30M5 20h30M5 24h30M5 16v8M35 16v8M20 16v8" />],
    ["plant", "Plant", <path d="M14 26h12l-2 8h-8zM20 26V12M20 18c-6 0-8-4-8-8 5 0 8 3 8 8zM20 15c5 0 7-3 7-7-4 0-7 3-7 7z" />],
    ["text", "Label", <path d="M10 12h20M20 12v18M15 30h10" />],
  ]],
];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// THE DRAWING BOARD: tables and everything else are added from the left (a tap, or dragged onto the floor), moved on the plan,
// and changed on the right. Nothing reaches the team, or the tables' QR codes, until it is saved.
//   start   { floor, at }: the floor to start from, and when it was saved (null: never)
export default function FloorEditor({ branch, start, theme, slot, guard, notify, onClose }) {
  const [base, setBase] = useState(start);
  // sel: the id of the thing chosen; tool: "wall" while one is drawn; past / next: the floors for undo and redo; lines: the
  // ones a table being moved is in line with
  const [state, setState] = useState(() => ({ floor: start.floor, sel: null, tool: null, past: [], next: [], lines: [] }));
  const [saving, setSaving] = useState(false);
  const [cards, setCards] = useState(null); // the tables whose QR cards are open
  const [conflict, setConflict] = useState(null); // the floor somebody else saved meanwhile
  const closeCards = useCallback(() => setCards(null), []);
  const closeConflict = useCallback(() => setConflict(null), []);
  const svg = useRef(null);
  const latest = useRef(state);
  latest.current = state;
  const typing = useRef(null); // the thing whose name is being typed: one step back for the whole word
  const drag = useRef(null);
  const skipClick = useRef(false);

  const { floor, sel, tool, lines } = state;
  const chosen = edit.find(floor, sel);
  const dirty = !same(floor, base.floor);

  // ── changes ──
  // change(floor, item) works on a copy; more: what else changes with it; from: the floor before, when it isn't the one shown
  const set = useCallback((more) => setState((latest.current = { ...latest.current, ...more })), []);
  const remember = useCallback((was) => ({ past: [...latest.current.past.slice(1 - KEPT_STEPS), was], next: [] }), []);
  const change = useCallback(
    (work, { step = true } = {}) => {
      const now = latest.current;
      const copy = edit.copyOf(now.floor);
      const more = work(copy, edit.find(copy, now.sel)) || {};
      if (step) typing.current = null;
      set({ floor: copy, lines: [], ...(step && remember(now.floor)), ...more });
    },
    [set, remember]
  );
  const travel = (from, to) => {
    const now = latest.current;
    const list = now[from];
    if (!list.length) return;
    const back = list[list.length - 1];
    typing.current = null;
    set({ floor: back, [from]: list.slice(0, -1), [to]: [...now[to], now.floor], sel: edit.find(back, now.sel) ? now.sel : null, tool: null, lines: [] });
  };
  const undo = () => travel("past", "next");
  const redo = () => travel("next", "past");
  const type = (value) => {
    const first = typing.current !== sel;
    typing.current = sel;
    change((_, item) => void (item[item.kind === "table" ? "name" : "label"] = value), { step: first });
    typing.current = sel;
  };

  const add = (kind, p) => {
    if (latest.current.floor.items.length >= ITEMS_MAX) return notify(ERRORS.floorFull, "error");
    if (kind === "wall" && !p) return set({ tool: latest.current.tool === "wall" ? null : "wall", sel: null });
    return change((copy) => ({ sel: edit.add(copy, kind, p).id, tool: null }));
  };
  const remove = () =>
    change((copy, item) => {
      copy.items = copy.items.filter((i) => i !== item);
      return { sel: null };
    });
  const duplicate = () => {
    if (latest.current.floor.items.length >= ITEMS_MAX) return notify(ERRORS.floorFull, "error");
    return change((copy, item) => ({ sel: edit.duplicate(copy, item).id }));
  };

  // ── the pointer ──
  // the floor's own centimetres under the pointer
  const pointOf = (event) => {
    const view = svg.current.viewBox.baseVal;
    const b = svg.current.getBoundingClientRect();
    const scale = Math.min(b.width / view.width, b.height / view.height);
    return {
      x: view.x + view.width / 2 + (event.clientX - b.left - b.width / 2) / scale,
      y: view.y + view.height / 2 + (event.clientY - b.top - b.height / 2) / scale,
    };
  };
  // While something is dragged every step starts again from the floor before (d.was), so the way there leaves nothing behind.
  const dragTo = (d, work) => {
    const copy = edit.copyOf(d.was);
    const lined = work(copy) || [];
    typing.current = null;
    set({ floor: copy, lines: lined, ...(!d.moved && remember(d.was)) });
    d.moved = true;
  };
  function onMove(event) {
    const d = drag.current;
    if (!d) return;
    if (d.type === "new") {
      if (!d.moved && Math.hypot(event.clientX - d.x, event.clientY - d.y) < 6) return;
      const b = svg.current.getBoundingClientRect();
      if (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom) return;
      const p = pointOf(event);
      if (!d.id) {
        add(d.kind, p);
        d.id = latest.current.sel;
        d.was = latest.current.floor;
        d.moved = true;
        skipClick.current = true;
      }
      if (d.id) dragTo(d, (copy) => edit.place(copy, edit.find(copy, d.id), p));
      return;
    }
    const p = pointOf(event);
    if (!d.moved && Math.hypot(p.x - d.from.x, p.y - d.from.y) < 5) return;
    if (d.type === "move") dragTo(d, (copy) => edit.place(copy, edit.find(copy, d.id), { x: p.x + d.dx, y: p.y + d.dy }));
    if (d.type === "size") dragTo(d, (copy) => void edit.resize(copy, edit.find(copy, d.id), edit.find(d.was, d.id), d.from, p));
    if (d.type === "wall")
      dragTo(d, (copy) => {
        const wall = edit.startWall(copy, d.from);
        edit.stretchWall(wall, { x: wall.x, y: wall.y }, p);
        d.id = wall.id;
        d.length = wall.w;
      });
  }
  function onUp() {
    const d = drag.current;
    drag.current = null;
    window.removeEventListener("pointermove", handlers.current.move);
    window.removeEventListener("pointerup", handlers.current.up);
    window.removeEventListener("pointercancel", handlers.current.up);
    setTimeout(() => (skipClick.current = false), 0);
    if (!d?.moved) return;
    if (d.type !== "wall") return set({ lines: [] });
    if (d.length >= 30) set({ sel: d.id, tool: null });
    else set({ floor: d.was, past: latest.current.past.slice(0, -1) }); // only a dot: no wall
  }
  const handlers = useRef({});
  const newest = useRef({});
  newest.current = { onMove, onUp };
  if (!handlers.current.move) handlers.current = { move: (event) => newest.current.onMove(event), up: () => newest.current.onUp() };
  const begin = (d) => {
    drag.current = { moved: false, was: latest.current.floor, ...d };
    window.addEventListener("pointermove", handlers.current.move);
    window.addEventListener("pointerup", handlers.current.up);
    window.addEventListener("pointercancel", handlers.current.up);
  };
  useEffect(() => () => handlers.current.up(), []);
  // with a finger: what it holds moves, not the page (CSS can't say so for the parts of a drawing)
  useEffect(() => {
    const el = svg.current;
    const hold = (event) => {
      if (event.cancelable && (latest.current.tool === "wall" || event.target.closest("[data-id], [data-grip]"))) event.preventDefault();
    };
    el.addEventListener("touchstart", hold, { passive: false });
    return () => el.removeEventListener("touchstart", hold);
  }, []);

  function onDown(event) {
    if (event.button > 0 || drag.current) return;
    const from = pointOf(event);
    const id = event.target.closest("[data-id]")?.dataset.id || null;
    if (tool === "wall") {
      if (floor.items.length >= ITEMS_MAX) return notify(ERRORS.floorFull, "error");
      begin({ type: "wall", from });
    } else if (event.target.closest("[data-grip]")) begin({ type: "size", id: sel, from });
    else {
      if (id !== sel) set({ sel: id });
      if (!id) return undefined; // (the page can still be scrolled there)
      const item = edit.find(floor, id);
      begin({ type: "move", id, from, dx: item.x - from.x, dy: item.y - from.y });
    }
    svg.current.setPointerCapture?.(event.pointerId);
    event.preventDefault();
    svg.current.focus({ preventScroll: true });
    return undefined;
  }

  // ── the keyboard ──
  function onKeyDown(event) {
    if (cards || conflict || event.target.closest("input")) return;
    const key = event.key.toLowerCase();
    const run = (work) => {
      event.preventDefault();
      work();
    };
    const ctrl = event.ctrlKey || event.metaKey;
    if (ctrl && (key === "y" || (key === "z" && event.shiftKey))) return run(redo);
    if (ctrl && key === "z") return run(undo);
    const table = event.target.closest(".it");
    if (table && (key === "enter" || key === " ")) {
      return run(() => {
        set({ sel: table.dataset.id });
        svg.current.focus({ preventScroll: true });
      });
    }
    if (key === "escape") return set({ sel: null, tool: null });
    if (!chosen) return undefined;
    if (ctrl && key === "d") return run(duplicate);
    if (key === "delete" || key === "backspace") return run(remove);
    const by = { arrowleft: [-10, 0], arrowright: [10, 0], arrowup: [0, -10], arrowdown: [0, 10] }[key];
    if (by && !event.target.closest("button")) return run(() => change((copy, item) => edit.nudge(copy, item, ...by)));
    return undefined;
  }

  // ── saving ──
  async function save(seen = base.at) {
    setSaving(true);
    const value = readFloor(floor);
    const { data, error } = await saveFloor(branch.id, value, seen);
    if (error) {
      console.error("Rately: couldn't save the tables", error);
      notify(error.code ? saveErrorText(error, "the tables") : ERRORS.floorNotSaved, "error");
    } else if (data.conflict) {
      const theirs = await getFloor(branch.id);
      if (theirs.error) notify(ERRORS.floorNotSaved, "error");
      else setConflict({ floor: readFloor(theirs.data.floor) || newFloor(), at: theirs.data.at });
    } else {
      setBase({ floor: value, at: data.at });
      set({ floor: value });
      keepFloor(branch.id, value, data.at);
      notify("Saved. The team sees it now");
    }
    setSaving(false);
  }
  const keepMine = () => {
    const { at } = conflict;
    setConflict(null);
    save(at);
  };
  const takeTheirs = useCallback(() => {
    if (!conflict) return;
    setBase(conflict);
    set({ floor: conflict.floor, sel: null, tool: null, past: [], next: [], lines: [] });
    keepFloor(branch.id, conflict.floor, conflict.at);
    setConflict(null);
  }, [conflict, branch.id, set]);
  const discard = () => {
    typing.current = null;
    set({ floor: base.floor, sel: null, tool: null, past: [], next: [], lines: [] });
  };

  // leaving with something not saved: the dashboard asks (guard), and the browser before the page closes
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    guard.current = () => !window.confirm("Your tables aren't saved. Leave without saving?");
    window.addEventListener("beforeunload", warn);
    return () => {
      guard.current = null;
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty, guard]);

  // ── the plan, and what is chosen on top of it ──
  // (two layers: choosing a table leaves the plan as it is, or the finger on it would lose it)
  const plan = useMemo(() => {
    const { box, body } = drawFloor("plan", floor);
    return { box, html: { __html: body } };
  }, [floor]);
  const over = useMemo(() => {
    const item = edit.find(floor, sel);
    let marks = lines.map((l) => (l.x != null ? `<path class="guide" d="M${l.x} 0V${floor.h}"/>` : `<path class="guide" d="M0 ${l.y}H${floor.w}"/>`)).join("");
    if (item) {
      const table = item.kind === "table";
      const [w, h] = table ? sizeOf(item) : [item.w, Math.max(item.h, 16)];
      const grow = table ? 54 : 9;
      const deep = item.kind === "counter" || item.kind === "sofa";
      const grip = table || item.kind === "plant" || item.kind === "text" ? "" : `<circle class="grip" data-grip="1" cx="${w / 2 + grow}" cy="${deep ? h / 2 + grow : 0}" r="11"/>`;
      marks += `<g transform="translate(${item.x} ${item.y}) rotate(${item.rot})"><rect class="chosen" x="${-w / 2 - grow}" y="${-h / 2 - grow}" width="${w + 2 * grow}" height="${h + 2 * grow}" rx="${table && item.shape === "round" ? w / 2 + grow : 14}"/>${grip}</g>`;
    }
    return { __html: marks };
  }, [floor, sel, lines]);

  const tables = tablesOf(floor);
  const savedCodes = new Set(tablesOf(base.floor).map((t) => (base.at ? t.code : "")));
  const printable = tables.filter((t) => savedCodes.has(t.code)); // (a new table's code works once it is saved)
  return (
    <div className="tbl-setup" onKeyDown={onKeyDown}>
      {slot &&
        createPortal(
          <>
            {dirty && <span className="muted tbl-unsaved">Not saved yet</span>}
            {dirty ? (
              <button type="button" className="tbtn" disabled={saving} onClick={discard}>DISCARD</button>
            ) : (
              <button type="button" className="tbtn" onClick={onClose}>BACK TO LIVE</button>
            )}
            <button type="button" className="tbtn primary with-icon" disabled={!dirty || saving} onClick={() => save()}>
              {saving && <span className="spin" aria-hidden="true" />}
              SAVE CHANGES
            </button>
          </>,
          slot
        )}
      <div className="panel tbl-box" role="toolbar" aria-label="Add to the floor">
        {TOOLS.map(([group, list]) => (
          <div key={group}>
            <h3>{group}</h3>
            <div className="tbl-picks">
              {list.map(([kind, name, drawing]) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={kind === "wall" ? tool === "wall" : undefined}
                  onPointerDown={(event) => event.pointerType === "mouse" && !event.button && kind !== "wall" && begin({ type: "new", kind, x: event.clientX, y: event.clientY })}
                  onClick={() => !skipClick.current && add(kind)}
                >
                  <svg viewBox="0 0 40 40" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {drawing}
                  </svg>
                  <span>{name}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <FloorFrame
        design="plan"
        side={theme}
        className="panel"
        drawing={
          <svg
            ref={svg}
            className={`scene plan editing${tool === "wall" ? " drawing" : ""}`}
            viewBox={plan.box.join(" ")}
            style={{ "--ratio": plan.box[2] / plan.box[3] }}
            tabIndex={0}
            role="application"
            aria-label="Your floor. Choose a table with Tab and Enter, then move it with the arrow keys."
            onPointerDown={onDown}
          >
            <g dangerouslySetInnerHTML={plan.html} />
            <g dangerouslySetInnerHTML={over} />
          </svg>
        }
      >
        <div className="tbl-bar">
          <button type="button" className="tbl-round" aria-label="Undo" title="Undo" disabled={!state.past.length} onClick={undo}>
            <Icon name="undo" size={16} />
          </button>
          <button type="button" className="tbl-round" aria-label="Redo" title="Redo" disabled={!state.next.length} onClick={redo}>
            <Icon name="redo" size={16} />
          </button>
          <span className={tool === "wall" ? "tbl-hint on" : "tbl-hint"} role="status">
            {tool === "wall"
              ? "Press and drag on the floor to draw the wall."
              : `${tables.length} ${tables.length === 1 ? "table" : "tables"}, ${tables.reduce((n, t) => n + t.seats, 0)} seats`}
          </span>
          <button type="button" className="tbtn with-icon" disabled={!printable.length} onClick={() => setCards(printable)}>
            <Icon name="qr" size={14} />
            ALL QR CODES
          </button>
        </div>
      </FloorFrame>
      <Inspector
        floor={floor}
        item={chosen}
        branch={branch}
        coded={chosen?.kind === "table" && savedCodes.has(chosen.code)}
        onStep={(key, by) => change((copy, item) => edit.step(copy, item, key, by))}
        onType={type}
        onShape={(shape) => change((_, item) => edit.reshape(item, shape))}
        onStay={(stay) => change(({ rules }) => void Object.assign(rules, { stay, off: Math.max(rules.off, rules.join) }))}
        onTurn={() => change((_, item) => edit.turn(item))}
        onCopy={duplicate}
        onRemove={remove}
        onClear={() => change((copy) => void (copy.items = []))}
        onCard={() => setCards([chosen])}
      />
      {cards && <QrCards tables={cards} branch={branch} notify={notify} onClose={closeCards} />}
      {conflict && (
        <Modal title="Somebody else changed these tables" onClose={closeConflict}>
          <p className="muted">They saved while you were drawing. Which floor stays?</p>
          <div className="tools tbl-modal-acts">
            <button type="button" className="tbtn" onClick={takeTheirs}>KEEP THEIRS</button>
            <button type="button" className="tbtn primary" onClick={keepMine}>KEEP MINE</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
