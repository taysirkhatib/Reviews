import { TIME_PRESETS, toIsoDay } from "../../lib/timeFilter";
import "../../styles/dash-extra.css";

// Time filter: pick a preset (Today, Yesterday, Last 7 days...) or enter a day / date range.
export default function TimeFilter({ value, onChange }) {
  const today = toIsoDay(new Date());
  const weekAgo = toIsoDay(new Date(Date.now() - 6 * 864e5));
  const set = (patch) => onChange({ ...value, ...patch });

  function changePreset(preset) {
    // start the date pickers on something useful
    if (preset === "day") set({ preset, from: value.from || today });
    else if (preset === "range") set({ preset, from: value.from || weekAgo, to: value.to || today });
    else set({ preset });
  }

  return (
    <div className="time-row">
      <select aria-label="Time" value={value.preset} onChange={(event) => changePreset(event.target.value)}>
        {TIME_PRESETS.map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
      {value.preset === "day" && (
        <input
          type="date"
          aria-label="Day"
          max={today}
          value={value.from}
          onChange={(event) => set({ from: event.target.value })}
        />
      )}
      {value.preset === "range" && (
        <>
          <input
            type="date"
            aria-label="From"
            max={value.to || today}
            value={value.from}
            onChange={(event) => set({ from: event.target.value })}
          />
          <span className="to">to</span>
          <input
            type="date"
            aria-label="To"
            min={value.from || undefined}
            max={today}
            value={value.to}
            onChange={(event) => set({ to: event.target.value })}
          />
        </>
      )}
    </div>
  );
}
