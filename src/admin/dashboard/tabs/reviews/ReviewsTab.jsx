import { useMemo, useState } from "react";
import { LOW_RATING_MAX } from "../../../../config/settings";
import { QUESTIONS } from "../../../../core/questions";
import { exportCsv } from "../../../exports/csv";
import { exportPdf } from "../../../exports/pdf";
import { describeTime } from "../../lib/timeFilter";
import { useBranchLabel } from "../../lib/branchLabel";
import CountSelect, { limitRows } from "../../components/CountSelect";
import ReviewsTable from "../../components/ReviewsTable";
import SelectMenu from "../../../shell/SelectMenu";

const STAR_FILTERS = [
  ["all", "All"],
  ["5", "5 ★"],
  ["4", "4 ★"],
  ["low", `${LOW_RATING_MAX} ★ or less`],
];
const COMMENT_FILTERS = [
  ["all", "All"],
  ["with", "With comment"],
];
// (a function: the questions can be reworded in Settings while the page is open)
const metricsOf = () => [{ key: "overall", label: "Overall" }, ...QUESTIONS];

function matchesStars(value, filter) {
  if (filter === "all") return true;
  if (filter === "low") return Boolean(value) && value <= LOW_RATING_MAX;
  return value === Number(filter);
}

// One labelled row of filter chips (Stars, Comments).
function ChipFilter({ label, options, value, onChange }) {
  return (
    <div className="filter">
      <span>{label}</span>
      <div className="chips" role="group" aria-label={label}>
        {options.map(([option, text]) => (
          <button
            key={option}
            type="button"
            className={value === option ? "chip active" : "chip"}
            onClick={() => onChange(option)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

// REVIEWS: browse the reviews in the chosen time (top filter) by question, stars and comment.
// EXPORT CSV / EXPORT PDF export every review matching the filters (not just the rows shown).
// commentsOnly: open with "With comment" already on (the Overview's SEE ALL).
// branchScope: which branch these are ("Downtown", "All branches"), for the PDF; null with one branch.
export default function ReviewsTab({ reviews, time, commentsOnly = false, branchScope = null }) {
  const branchOf = useBranchLabel();
  const [metric, setMetric] = useState("overall");
  const [stars, setStars] = useState("all");
  const [comment, setComment] = useState(commentsOnly ? "with" : "all");
  const [limit, setLimit] = useState(10);
  const [message, setMessage] = useState("");
  const [exporting, setExporting] = useState(null); // "csv" | "pdf" while the button shows "PREPARING…"

  const filtered = useMemo(
    () => reviews.filter((r) => matchesStars(r[metric], stars) && (comment === "all" || Boolean(r.comment))),
    [reviews, metric, stars, comment]
  );
  const rows = limitRows(filtered, limit);
  const filtersActive = metric !== "overall" || stars !== "all" || comment !== "all";

  function clearFilters() {
    setMetric("overall");
    setStars("all");
    setComment("all");
  }

  // Brief "PREPARING…" feedback on the button while the file is made / the report tab opens.
  function flashExporting(kind) {
    setExporting(kind);
    setTimeout(() => setExporting(null), 1000);
  }

  function handleExportCsv() {
    flashExporting("csv");
    exportCsv(filtered, "", branchOf);
  }

  function handleExportPdf() {
    // the report tab must open straight from the click, or browsers block it
    const opened = exportPdf(
      filtered,
      [
        ...(branchScope ? [["Branch", branchScope]] : []),
        ["Time", describeTime(time)],
        ["Question", metricsOf().find((m) => m.key === metric).label],
        ["Stars", STAR_FILTERS.find(([value]) => value === stars)[1]],
        ["Comments", COMMENT_FILTERS.find(([value]) => value === comment)[1]],
      ],
      branchOf
    );
    setMessage(opened ? "" : "Your browser blocked the new tab. Allow pop-ups for this site, then try again.");
    if (opened) flashExporting("pdf");
  }

  const exportLabel = (kind, label) =>
    exporting === kind ? (
      <>
        <span className="spin" aria-hidden="true" />
        PREPARING…
      </>
    ) : (
      label
    );

  return (
    <section className="panel full panel-gap">
      <div className="panel-head">
        <h3>REVIEWS</h3>
        <div className="tools">
          <button className="tbtn" onClick={handleExportCsv} disabled={filtered.length === 0 || Boolean(exporting)}>
            {exportLabel("csv", "EXPORT CSV")}
          </button>
          <button className="tbtn" onClick={handleExportPdf} disabled={filtered.length === 0 || Boolean(exporting)}>
            {exportLabel("pdf", "EXPORT PDF")}
          </button>
          <CountSelect value={limit} onChange={setLimit} total={filtered.length} />
        </div>
      </div>
      {message && <p className="msg">{message}</p>}

      <div className="filters">
        <div className="filter">
          <span aria-hidden="true">Question</span>
          <SelectMenu
            label="Question"
            icon={metricsOf().find((m) => m.key === metric)?.icon || "star"}
            value={metric}
            options={metricsOf().map((m) => ({
              value: m.key,
              label: m.label,
              icon: m.icon || "star",
              hint: m.key === "overall" ? "The review's average of every question" : `Stars given for ${m.short || m.label}`,
            }))}
            onChange={setMetric}
            active={metric !== "overall"}
          />
        </div>
        <ChipFilter label="Stars" options={STAR_FILTERS} value={stars} onChange={setStars} />
        <ChipFilter label="Comments" options={COMMENT_FILTERS} value={comment} onChange={setComment} />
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
