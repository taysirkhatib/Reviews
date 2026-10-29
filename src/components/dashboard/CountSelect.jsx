import "../../styles/dash-extra.css";

const OPTIONS = [10, 20, 30, "all"];

// How many rows to show: Last 10 / 20 / 30 / All.
export default function CountSelect({ value, onChange }) {
  return (
    <select
      className="count-select"
      aria-label="How many reviews to show"
      value={value}
      onChange={(event) => onChange(event.target.value === "all" ? "all" : Number(event.target.value))}
    >
      {OPTIONS.map((option) => (
        <option key={option} value={option}>
          {option === "all" ? "All" : `Last ${option}`}
        </option>
      ))}
    </select>
  );
}

export const limitRows = (rows, limit) => (limit === "all" ? rows : rows.slice(0, limit));
