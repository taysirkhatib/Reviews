import { useEffect, useRef, useState } from "react";
import Icon from "../../../ui/Icon";
import { toIsoDay } from "../lib/timeFilter";

const fromIso = (iso) => new Date(`${iso}T00:00:00`);
const addDays = (iso, n) => {
  const d = fromIso(iso);
  d.setDate(d.getDate() + n);
  return toIsoDay(d);
};
const monthOf = (iso) => iso.slice(0, 7); // "YYYY-MM"
const shiftMonth = (ym, n) => {
  const [y, m] = ym.split("-").map(Number);
  return toIsoDay(new Date(y, m - 1 + n, 1)).slice(0, 7);
};

// Monday-first week day names in the browser's language ("Mo", "Tu"…).
const WEEKDAYS = Array.from({ length: 7 }, (_, i) =>
  new Date(2024, 0, 1 + i).toLocaleDateString([], { weekday: "short" }).slice(0, 2)
);

// A month of days to pick one day or a range: the first tap starts, the second ends (either order).
// from / to: "YYYY-MM-DD" (to may be null while choosing); faint: { from, to } shown lightly (the current
// filter); max: the last day that can be picked (today). Arrow keys move between days, Enter picks.
export default function MiniCalendar({ from, to, faint, max, onPick }) {
  const [month, setMonth] = useState(() => monthOf(to || from || max));
  const [hover, setHover] = useState(null);
  const [focusDay, setFocusDay] = useState(() => to || from || max);
  const grid = useRef(null);
  const wantFocus = useRef(false);

  useEffect(() => {
    if (!wantFocus.current) return;
    wantFocus.current = false;
    grid.current?.querySelector(`[data-day="${focusDay}"]`)?.focus();
  }, [focusDay, month]);

  const [y, m] = month.split("-").map(Number);
  const blanks = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const count = new Date(y, m, 0).getDate();
  const days = Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
  const title = new Date(y, m - 1, 1).toLocaleDateString([], { month: "long", year: "numeric" });
  const canNext = month < monthOf(max);
  // the one day Tab lands on in this month
  const tabDay = monthOf(focusDay) === month ? focusDay : month === monthOf(max) ? max : days[0];

  // the range to draw: the chosen one, or (while choosing the end) up to the day under the pointer
  const end = to || (from && hover) || from;
  const [lo, hi] = from && end ? [from, end].sort() : [null, null];

  function moveFocus(day) {
    if (day > max) return;
    wantFocus.current = true;
    setFocusDay(day);
    if (monthOf(day) !== month) setMonth(monthOf(day));
  }

  function onKeyDown(event) {
    const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (!(event.key in steps)) return;
    event.preventDefault();
    moveFocus(addDays(focusDay, steps[event.key]));
  }

  return (
    <div className="cal">
      <div className="cal-head">
        <button type="button" className="cal-nav" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}>
          <Icon name="chevronLeft" size={16} />
        </button>
        <b aria-live="polite">{title}</b>
        <button
          type="button"
          className="cal-nav"
          aria-label="Next month"
          disabled={!canNext}
          onClick={() => setMonth(shiftMonth(month, 1))}
        >
          <Icon name="chevronRight" size={16} />
        </button>
      </div>
      <div className="cal-grid" role="grid" aria-label={title} ref={grid} onKeyDown={onKeyDown} onMouseLeave={() => setHover(null)}>
        {WEEKDAYS.map((d) => (
          <span key={d} className="cal-wd" role="columnheader">
            {d}
          </span>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <span key={`b${i}`} />
        ))}
        {days.map((day) => {
          const future = day > max;
          const inSel = lo && day >= lo && day <= hi;
          const inFaint = !lo && faint?.from && day >= faint.from && day <= faint.to;
          const cls = [
            "cal-day",
            day === max && "today",
            inSel && "in",
            inSel && day === lo && "start",
            inSel && day === hi && "end",
            inSel && !to && "preview",
            inFaint && "faint",
            inFaint && day === faint.from && "start",
            inFaint && day === faint.to && "end",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <button
              key={day}
              type="button"
              data-day={day}
              className={cls}
              disabled={future}
              tabIndex={day === tabDay ? 0 : -1}
              aria-pressed={Boolean(inSel && (day === lo || day === hi))}
              aria-label={fromIso(day).toLocaleDateString([], { dateStyle: "full" })}
              onMouseEnter={() => setHover(day)}
              onFocus={() => setFocusDay(day)}
              onClick={() => onPick(day)}
            >
              <span>{Number(day.slice(8))}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
