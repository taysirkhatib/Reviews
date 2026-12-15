import Icon from "../../../ui/Icon";
import "./StatBoxes.css";

// THE BOXES ON TOP of the Reviews and Feedback tabs: four boxes, each with an icon, a label, the number, a small
// picture of it and a line under it (a change against the period before, what is still open…). No percentages.
// boxes: [{ key, label, icon, value, unit?, tone?: "gold" | "red", note?, noteTone?: "up" | "down" | "red",
//          picture?: { spark: [numbers] } | { ring: 0…1 } | { bar: 0…1 },
//          onClick?: () => …, active?: bool }]
// A box with onClick is a button (a filter on the list under it); `active` lights it.
export default function StatBoxes({ boxes, label = "Summary" }) {
  return (
    <div className="sx" role="group" aria-label={label}>
      {boxes.map((box) => {
        const Tag = box.onClick ? "button" : "div";
        const props = box.onClick ? { type: "button", onClick: box.onClick, "aria-pressed": Boolean(box.active) } : {};
        return (
          <Tag key={box.key} className={`sx-box${box.tone ? ` ${box.tone}` : ""}${box.active ? " on" : ""}`} {...props}>
            <span className="sx-head">
              <span className="sx-icon" aria-hidden="true">
                <Icon name={box.icon} size={15} />
              </span>
              <span className="sx-label">{box.label}</span>
            </span>
            <span className="sx-main">
              <span className="sx-value">
                <b>{box.value}</b>
                {box.unit && <small>{box.unit}</small>}
              </span>
              {box.picture?.spark && <Spark points={box.picture.spark} />}
              {box.picture?.ring !== undefined && <Ring value={box.picture.ring} />}
            </span>
            {box.picture?.bar !== undefined && (
              <span className="sx-bar" aria-hidden="true">
                <i style={{ width: `${Math.round(Math.min(1, Math.max(0, box.picture.bar)) * 100)}%` }} />
              </span>
            )}
            {box.note && <span className={`sx-note${box.noteTone ? ` ${box.noteTone}` : ""}`}>{box.note}</span>}
          </Tag>
        );
      })}
    </div>
  );
}

// small bars, one a day; the last (today) in the box's colour
function Spark({ points }) {
  const max = Math.max(1, ...points);
  return (
    <span className="sx-spark" aria-hidden="true">
      {points.map((n, i) => (
        <i key={i} className={i === points.length - 1 ? "now" : undefined} style={{ height: `${Math.max(8, Math.round((n / max) * 100))}%` }} />
      ))}
    </span>
  );
}

function Ring({ value }) {
  const c = 2 * Math.PI * 15;
  const v = Math.min(1, Math.max(0, value));
  return (
    <svg className="sx-ring" width="54" height="54" viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r="15" />
      <circle cx="18" cy="18" r="15" className="fill" strokeDasharray={`${(c * v).toFixed(1)} ${c.toFixed(1)}`} transform="rotate(-90 18 18)" />
    </svg>
  );
}

// Counts per day for the last `days` days up to `end` (default today), oldest first: the spark's bars.
export function perDay(rows, days = 10, end = new Date()) {
  const last = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  const counts = Array(days).fill(0);
  rows.forEach((row) => {
    const d = new Date(row.created_at);
    const at = Math.round((last - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    if (at >= 0 && at < days) counts[days - 1 - at] += 1;
  });
  return counts;
}

// "▲ 15 vs the 30 days before" / "▼ 0.2 …" / "Same as …"; null when there is nothing to compare with.
export function change(now, before, compare, digits = 0) {
  if (before == null || !compare || Number.isNaN(before)) return null;
  const diff = Number((now - before).toFixed(digits));
  if (!diff) return { note: `Same as ${compare.replace(/^vs /, "")}`, noteTone: undefined };
  return { note: `${diff > 0 ? "▲" : "▼"} ${Math.abs(diff).toFixed(digits)} ${compare}`, noteTone: diff > 0 ? "up" : "down" };
}
