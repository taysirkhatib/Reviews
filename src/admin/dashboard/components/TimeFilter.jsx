import { useEffect, useState } from "react";
import Icon from "../../../ui/Icon";
import { DEFAULT_TIME, TIME_PRESETS, timeRange, toIsoDay } from "../lib/timeFilter";
import MiniCalendar from "./MiniCalendar";
import { onOptionKeys, PickerButton, PopoverPanel, usePopover } from "../../shell/Popover";

const QUICK = TIME_PRESETS.filter(([id]) => id !== "day" && id !== "range");
const fromIso = (iso) => new Date(`${iso}T00:00:00`);
const thisYear = () => new Date().getFullYear();

// "Thu, Dec 3" / "Dec 3, 2025" (other years) and "Dec 1 – 7" style spans, in the browser's language.
function dayText(iso, weekday = false) {
  const d = fromIso(iso);
  return d.toLocaleDateString([], {
    ...(weekday ? { weekday: "short" } : {}),
    month: "short",
    day: "numeric",
    ...(d.getFullYear() !== thisYear() ? { year: "numeric" } : {}),
  });
}
function spanText(from, to) {
  if (from === to) return dayText(from);
  return `${dayText(from)} – ${dayText(to)}`;
}
const dayCount = (from, to) => Math.round((fromIso(to) - fromIso(from)) / 864e5) + 1;

// The filter's days as ISO strings { from, to } (inclusive), or null for "All time".
function isoSpan(value) {
  const { from, to } = timeRange(value);
  if (!from) return null;
  const last = to ? new Date(to.getTime() - 1) : new Date();
  return { from: toIsoDay(from), to: toIsoDay(last) };
}

// What the button shows.
function buttonText(value) {
  if (value.preset === "day" && value.from) return dayText(value.from, true);
  if (value.preset === "range" && value.from && value.to) return spanText(value.from, value.to);
  return (TIME_PRESETS.find(([id]) => id === value.preset) || QUICK[3])[1];
}

function initialDraft(value) {
  if (value.preset === "day" && value.from) return { from: value.from, to: value.from };
  if (value.preset === "range" && value.from && value.to) return { from: value.from, to: value.to };
  return { from: null, to: null };
}

// Time filter: quick choices (Today, Last 7 days…) or any day / range on a calendar. Every tab follows it.
// label / initial: for another use of it (the Customers tab's "Last visit", which starts at All time).
export default function TimeFilter({ value, onChange, label = "Time", initial = DEFAULT_TIME }) {
  const pop = usePopover();
  return (
    <>
      <PickerButton
        pop={pop}
        icon="calendar"
        label={label}
        value={buttonText(value)}
        active={value.preset !== initial.preset}
      />
      {pop.open && <TimePanel pop={pop} label={label} value={value} onChange={onChange} />}
    </>
  );
}

// The open panel: quick choices, and a calendar that starts on the chosen day / range.
function TimePanel({ pop, label, value, onChange }) {
  const today = toIsoDay(new Date());
  const custom = value.preset === "day" || value.preset === "range";
  const [draft, setDraft] = useState(() => initialDraft(value));

  // focus the chosen quick choice (or, for custom dates, the calendar)
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const panel = pop.panel.current;
      const target = custom ? panel?.querySelector(".cal-day[tabindex='0']") : panel?.querySelector('[aria-selected="true"]');
      target?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [pop.panel, custom]);

  function pickQuick(preset) {
    onChange({ ...value, preset });
    pop.close();
  }

  // first tap starts a new selection; the second ends it (in either order)
  function pickDay(day) {
    setDraft((d) => {
      if (!d.from || d.to) return { from: day, to: null };
      return day < d.from ? { from: day, to: d.from } : { from: d.from, to: day };
    });
  }

  function apply() {
    const to = draft.to || draft.from;
    onChange(draft.from === to ? { preset: "day", from: draft.from, to: "" } : { preset: "range", from: draft.from, to });
    pop.close();
  }

  const current = isoSpan(value);
  const saved = initialDraft(value);
  let note = "Tap a day, or two days for a range.";
  if (draft.from && !draft.to) note = `${dayText(draft.from, true)} · tap another day for a range`;
  if (draft.from && draft.to) {
    const n = dayCount(draft.from, draft.to);
    note = `${spanText(draft.from, draft.to)} · ${n} ${n === 1 ? "day" : "days"}`;
  }
  const unchanged = custom && draft.from === saved.from && (draft.to || draft.from) === saved.to;

  return (
    <PopoverPanel pop={pop} title={label} className="time-pop">
      <div className="time-quick" role="listbox" aria-label="Quick choices" onKeyDown={onOptionKeys}>
        {QUICK.map(([id, label]) => {
          const selected = value.preset === id;
          const span = isoSpan({ preset: id });
          return (
            <button
              key={id}
              type="button"
              role="option"
              aria-selected={selected}
              tabIndex={selected || (custom && id === QUICK[0][0]) ? 0 : -1}
              className={selected ? "pop-opt selected" : "pop-opt"}
              onClick={() => pickQuick(id)}
            >
              <span className="pop-opt-text">
                <b>{label}</b>
                <small>{span ? spanText(span.from, span.to) : "Every review"}</small>
              </span>
              <span className="pop-check" aria-hidden="true">
                {selected && <Icon name="check" size={16} />}
              </span>
            </button>
          );
        })}
      </div>

      <div className="time-custom">
        <p className="pop-label">{custom ? "Your dates" : "Or pick dates"}</p>
        <MiniCalendar from={draft.from} to={draft.to} faint={draft.from ? null : current} max={today} onPick={pickDay} />
        <div className="time-foot">
          <span className={draft.from ? "time-note set" : "time-note"}>{note}</span>
          <button type="button" className="tbtn primary-btn" disabled={!draft.from || unchanged} onClick={apply}>
            APPLY
          </button>
        </div>
      </div>
    </PopoverPanel>
  );
}
