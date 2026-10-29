import { useMemo, useState } from "react";
import { LOW_RATING_MAX } from "../../../../config/settings";
import { QUESTIONS } from "../../../../config/questions";
import { exportPdf } from "../../lib/pdf";
import { describeTime } from "../../lib/timeFilter";
import CountSelect, { limitRows } from "../../components/CountSelect";
import ReviewsTable from "../../components/ReviewsTable";

const STAR_FILTERS = [
  ["all", "All"],
  ["5", "5 ★"],
  ["4", "4 ★"],
  ["low", `${LOW_RATING_MAX} ★ or less`],
];
const METRICS = [{ key: "overall", label: "Overall" }, ...QUESTIONS];

function matchesStars(value, filter) {
  if (filter === "all") return true;
  if (filter === "low") return Boolean(value) && value <= LOW_RATING_MAX;
  return value === Number(filter);
}

// REVIEWS: browse the reviews in the chosen time (top filter) by question and stars.
// EXPORT PDF exports every review matching the filters (not just the rows shown).
export default function ReviewsTab({ reviews, time }) {
  const [metric, setMetric] = useState("overall");
  const [stars, setStars] = useState("all");
  const [limit, setLimit] = useState(10);
  const [message, setMessage] = useState("");

  const filtered = useMemo(
    () => reviews.filter((r) => matchesStars(r[metric], stars)),
    [reviews, metric, stars]
  );
  const rows = limitRows(filtered, limit);
  const filtersActive = metric !== "overall" || stars !== "all";

  function clearFilters() {
    setMetric("overall");
    setStars("all");
  }

  function handleExportPdf() {
    const opened = exportPdf(filtered, [
      ["Time", describeTime(time)],
      ["Question", METRICS.find((m) => m.key === metric).label],
      ["Stars", STAR_FILTERS.find(([value]) => value === stars)[1]],
    ]);
    setMessage(opened ? "" : "Your browser blocked the new tab. Allow pop-ups for this site, then try again.");
  }

  return (
    <section className="panel full panel-gap">
      <div className="panel-head">
        <h3>REVIEWS</h3>
        <div className="tools">
          <button className="tbtn" onClick={handleExportPdf} disabled={filtered.length === 0}>
            EXPORT PDF
          </button>
          <CountSelect value={limit} onChange={setLimit} />
        </div>
      </div>
      {message && <p className="msg">{message}</p>}

      <div className="filters">
        <label className="filter">
          <span>Question</span>
          <select value={metric} onChange={(event) => setMetric(event.target.value)}>
            {METRICS.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <div className="filter">
          <span>Stars</span>
          <div className="chips" role="group" aria-label="Star rating">
            {STAR_FILTERS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={stars === value ? "chip active" : "chip"}
                onClick={() => setStars(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {filtersActive && (
          <button className="lnk" onClick={clearFilters}>CLEAR FILTERS</button>
        )}
      </div>

      <p className="legend note-gap">
        Showing {rows.length} of {filtered.length} reviews.
      </p>

      {rows.length === 0 ? (
        <p className="msg">No reviews match these filters.</p>
      ) : (
        <ReviewsTable rows={rows} />
      )}
    </section>
  );
}
