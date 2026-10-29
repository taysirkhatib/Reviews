import { useState } from "react";
import { countReviews, deleteReviews } from "../../../shared/lib/api";

const PERIODS = [
  [1, "1 day"],
  [7, "1 week"],
  [30, "1 month"],
  [365, "1 year"],
];
const DAY_MS = 864e5;

// CLEAR DATA: permanently deletes old (or recent) reviews from Supabase to free space.
export default function ClearDataPanel({ onClose, onDeleted }) {
  const [mode, setMode] = useState("older");
  const [period, setPeriod] = useState(1);
  const [message, setMessage] = useState("");

  async function handleDelete() {
    const older = mode === "older";
    const cutoff = new Date(Date.now() - period * DAY_MS).toISOString();
    const [from, to] = older ? [null, cutoff] : [cutoff, null];
    const periodLabel = PERIODS.find(([days]) => days === period)[1];
    const label = `${older ? "older than" : "from the last"} ${periodLabel}`;

    setMessage("Counting…");
    const { count, error } = await countReviews(from, to);
    if (error) return setMessage(error.message);
    if (!count) return setMessage("No reviews in that period, nothing to delete.");

    if (!window.confirm(`Permanently delete ${count} review(s) ${label}? This can't be undone.`)) {
      return setMessage("");
    }

    const result = await deleteReviews(from, to);
    if (result.error) return setMessage(result.error.message);
    if (!result.count) {
      return setMessage("Failed - Fix the permission in database");
    }
    onDeleted(`Deleted ${result.count} review(s) ${label}.`);
  }

  return (
    <section className="panel panel-gap">
      <h3>CLEAR DATA</h3>
      <p className="legend" style={{ margin: "0 0 12px" }}>
        Permanently deletes reviews. Use EXPORT CSV first if you want a copy excel.
      </p>
      <div className="tools">
        <select value={mode} onChange={(event) => setMode(event.target.value)}>
          <option value="older">Older than</option>
          <option value="recent">From the last</option>
        </select>
        <select value={period} onChange={(event) => setPeriod(Number(event.target.value))}>
          {PERIODS.map(([days, label]) => (
            <option key={days} value={days}>
              {label}
            </option>
          ))}
        </select>
        <button className="tbtn" onClick={handleDelete}>DELETE</button>
        <button className="lnk" onClick={onClose}>CANCEL</button>
      </div>
      <p className="msg">{message}</p>
    </section>
  );
}
