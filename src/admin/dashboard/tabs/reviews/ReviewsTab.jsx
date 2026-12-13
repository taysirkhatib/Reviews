import { useEffect, useMemo, useRef, useState } from "react";
import Icon from "../../../../ui/Icon";
import { LOW_RATING_MAX } from "../../../../config/settings";
import { QUESTIONS, reasonsText } from "../../../../core/questions";
import { averageScore, formatAverage } from "../../../../core/format";
import { exportCsv } from "../../../exports/csv";
import { exportPdf } from "../../../exports/pdf";
import SelectMenu from "../../../shell/SelectMenu";
import { describeTime } from "../../lib/timeFilter";
import { useBranchLabel } from "../../lib/branchLabel";
import { isLow } from "../../lib/stats";
import "./Reviews.css";

const STAR_FILTERS = [
  ["all", "All"],
  ["5", "5★"],
  ["4", "4★"],
  ["low", `≤ ${LOW_RATING_MAX}★`],
];
const PAGE_SIZES = [10, 20, 50, 100];
// (a function: the questions can be reworded in Settings while the page is open)
const metricsOf = () => [{ key: "overall", label: "Overall" }, ...QUESTIONS];

function matchesStars(value, filter) {
  if (filter === "all") return true;
  if (filter === "low") return Boolean(value) && value <= LOW_RATING_MAX;
  return value === Number(filter);
}

// 4.0 and up gold, 3.0–3.9 grey, under 3 red
const toneOf = (score) => (score >= 4 ? "happy" : score >= 3 ? "okay" : "unhappy");

// "Dec 7" and "11:24"
const dayOf = (iso) => new Date(iso).toLocaleDateString([], { month: "short", day: "numeric", year: new Date(iso).getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
const timeOf = (iso) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

// The page numbers to show: 1 … 4 5 6 … 12
function pageList(page, count) {
  const wanted = new Set([0, count - 1, page - 1, page, page + 1].filter((p) => p >= 0 && p < count));
  const list = [];
  [...wanted].sort((a, b) => a - b).forEach((p, i, all) => {
    if (i && p - all[i - 1] > 1) list.push("…" + p);
    list.push(p);
  });
  return list;
}

// REVIEWS: every review in the chosen time (top filter), searchable and filtered by question, stars and comment.
// EXPORT makes a CSV file or a PDF report of every review matching the filters (not just this page).
// initialFilter: filters to open with ({ comment: "with" } from "See all comments", { metric, stars }…).
// branchScope: which branch these are ("Downtown", "All branches"), for the PDF; null with one branch.
export default function ReviewsTab({ reviews, time, initialFilter = null, branchScope = null }) {
  const branchOf = useBranchLabel();
  const [query, setQuery] = useState("");
  const [metric, setMetric] = useState(initialFilter?.metric || "overall");
  const [stars, setStars] = useState(initialFilter?.stars || "all");
  const [withComment, setWithComment] = useState(initialFilter?.comment === "with");
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(10);
  const [message, setMessage] = useState("");
  const [exporting, setExporting] = useState(null); // "csv" | "pdf" while the button shows PREPARING
  const [exportOpen, setExportOpen] = useState(false);
  const exportMenu = useRef(null);

  const valueOf = (review) => (metric === "overall" ? review.overall : review[metric]);
  const q = query.trim().toLowerCase();
  // everything but the stars, so each star chip can show how many it would leave
  const base = useMemo(
    () =>
      reviews.filter(
        (r) =>
          (!withComment || Boolean(r.comment)) &&
          (!q || [r.comment, r.contact_name, r.order_details, reasonsText(r)].some((text) => (text || "").toLowerCase().includes(q)))
      ),
    [reviews, withComment, q]
  );
  const filtered = useMemo(() => base.filter((r) => matchesStars(valueOf(r), stars)), [base, stars, metric]); // valueOf reads metric
  const pageCount = Math.max(1, Math.ceil(filtered.length / perPage));
  const at = Math.min(page, pageCount - 1);
  const rows = filtered.slice(at * perPage, at * perPage + perPage);
  const filtersActive = metric !== "overall" || stars !== "all" || withComment || Boolean(q);
  const filterKey = JSON.stringify([q, metric, stars, withComment, at, perPage]); // rows fade in when it changes

  // back to page 1 whenever the filters change
  useEffect(() => setPage(0), [q, metric, stars, withComment, perPage]);

  // close the export menu on a click outside it or Esc
  useEffect(() => {
    if (!exportOpen) return undefined;
    const onPointer = (event) => !exportMenu.current?.contains(event.target) && setExportOpen(false);
    const onKey = (event) => event.key === "Escape" && setExportOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [exportOpen]);

  function clearFilters() {
    setQuery("");
    setMetric("overall");
    setStars("all");
    setWithComment(false);
  }

  // Brief "PREPARING…" on the button while the file is made / the report tab opens.
  function flashExporting(kind) {
    setExporting(kind);
    setTimeout(() => setExporting(null), 1000);
  }

  function handleExport(kind) {
    setExportOpen(false);
    if (kind === "csv") {
      flashExporting("csv");
      exportCsv(filtered, "", branchOf);
      return;
    }
    // the report tab must open straight from the click, or browsers block it
    const opened = exportPdf(
      filtered,
      [
        ...(branchScope ? [["Branch", branchScope]] : []),
        ["Time", describeTime(time)],
        ["Question", metricsOf().find((m) => m.key === metric).label],
        ["Stars", STAR_FILTERS.find(([value]) => value === stars)[1]],
        ["Comments", withComment ? "With comment" : "All"],
        ...(q ? [["Search", query.trim()]] : []),
      ],
      branchOf
    );
    setMessage(opened ? "" : "Your browser blocked the new tab. Allow pop-ups for this site, then try again.");
    if (opened) flashExporting("pdf");
  }

  const avg = averageScore(filtered);

  return (
    <div className="reviews-tab">
      <div className="rv-stats">
        <div className="rv-stat">
          <span>MATCHING</span>
          <b>
            {filtered.length}
            <small> / {reviews.length}</small>
          </b>
        </div>
        <div className="rv-stat">
          <span>AVERAGE</span>
          <b>{filtered.length ? `${formatAverage(avg)} ★` : "–"}</b>
        </div>
        <div className="rv-stat">
          <span>WITH COMMENT</span>
          <b>{filtered.filter((r) => r.comment).length}</b>
        </div>
        <div className="rv-stat">
          <span>LOW (≤ {LOW_RATING_MAX} ★)</span>
          <b>{filtered.filter(isLow).length}</b>
        </div>
      </div>

      <section className="panel full rv-panel">
        <div className="rv-tools">
          <label className="rv-search">
            <Icon name="search" size={15} />
            <span className="sr-only">Search comments</span>
            <input type="search" placeholder="Search comments…" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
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
          <div className="seg-group" role="group" aria-label="Stars">
            {STAR_FILTERS.map(([value, label]) => (
              <button key={value} type="button" className="seg-btn" aria-pressed={stars === value} onClick={() => setStars(value)}>
                {label}
                <small>{base.filter((r) => matchesStars(valueOf(r), value)).length}</small>
              </button>
            ))}
          </div>
          <button type="button" role="switch" aria-checked={withComment} className="tbtn rv-switch" onClick={() => setWithComment((v) => !v)}>
            <span className="tog" aria-hidden="true">
              <i />
            </span>
            With comment
          </button>
          {filtersActive && (
            <button type="button" className="lnk rv-clear" onClick={clearFilters}>
              CLEAR ×
            </button>
          )}
          <div className="rv-export" ref={exportMenu}>
            <button
              type="button"
              className="tbtn primary-btn"
              aria-haspopup="menu"
              aria-expanded={exportOpen}
              disabled={filtered.length === 0 || Boolean(exporting)}
              onClick={() => setExportOpen((open) => !open)}
            >
              {exporting && <span className="spin" aria-hidden="true" />}
              {exporting ? `PREPARING ${exporting.toUpperCase()}…` : "EXPORT"}
              {!exporting && <Icon name="chevronDown" size={14} />}
            </button>
            {exportOpen && (
              <div className="menu" role="menu" aria-label="Export">
                <button role="menuitem" onClick={() => handleExport("csv")}>
                  <Icon name="download" size={16} />
                  <span>
                    CSV file
                    <small>For Excel / Google Sheets · {filtered.length} reviews</small>
                  </span>
                </button>
                <button role="menuitem" onClick={() => handleExport("pdf")}>
                  <Icon name="chart" size={16} />
                  <span>
                    PDF report
                    <small>With the filters written on top · {filtered.length} reviews</small>
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
        {message && <p className="msg">{message}</p>}

        {rows.length === 0 ? (
          <p className="msg rv-empty">
            No reviews match these filters.{" "}
            {filtersActive && (
              <button type="button" className="lnk" onClick={clearFilters}>
                CLEAR FILTERS
              </button>
            )}
          </p>
        ) : (
          <div className="tbl rv-table">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  {branchOf && <th>Branch</th>}
                  <th>Overall</th>
                  <th>Services</th>
                  <th>Comment</th>
                </tr>
              </thead>
              <tbody key={filterKey}>
                {rows.map((review, i) => {
                  const score = averageScore([review]);
                  const rounded = Math.round(score);
                  return (
                    <tr key={review.id} style={{ animationDelay: `${Math.min(i, 12) * 25}ms` }}>
                      <td>
                        <b className="rv-day">{dayOf(review.created_at)}</b>
                        <small className="rv-time">{timeOf(review.created_at)}</small>
                      </td>
                      {branchOf && (
                        <td>
                          <span className="rv-branch">{branchOf(review.branch_id)}</span>
                        </td>
                      )}
                      <td>
                        <span className="rv-overall">
                          <em className={`rv-score ${toneOf(score)}`}>{formatAverage(score)}</em>
                          <span className="rv-stars" aria-hidden="true">
                            {"★".repeat(rounded)}
                            <i>{"★".repeat(5 - rounded)}</i>
                          </span>
                        </span>
                      </td>
                      <td>
                        <span className="rv-chips">
                          {QUESTIONS.filter((qq) => review[qq.key]).map((qq) => (
                            <span key={qq.key} className={`rv-chip ${toneOf(review[qq.key])}`}>
                              {qq.short || qq.label} <b>{review[qq.key]}</b>
                            </span>
                          ))}
                        </span>
                      </td>
                      {/* one line each: "What was wrong?", the comment, the order (bdi keeps Arabic text in order) */}
                      <td className={review.comment || reasonsText(review) || review.order_details ? "cmt" : "cmt none"}>
                        {reasonsText(review) && (
                          <span className="rv-line">
                            <em className="fu-why-tag">{reasonsText(review)}</em>
                          </span>
                        )}
                        {review.comment && (
                          <span className="rv-line">
                            <b className="rv-label">Comment:</b> <bdi>{review.comment}</bdi>
                          </span>
                        )}
                        {review.order_details && (
                          <span className="rv-line rv-order">
                            <b className="rv-label">Order:</b> <bdi>{review.order_details}</bdi>
                          </span>
                        )}
                        {!review.comment && !reasonsText(review) && !review.order_details && "No comment"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > 0 && (
          <div className="rv-pages">
            <SelectMenu
              label="Rows per page"
              icon="layers"
              value={perPage}
              options={PAGE_SIZES.map((n) => ({ value: n, label: `${n} per page`, hint: `Show ${n} reviews at a time` }))}
              onChange={setPerPage}
              active={perPage !== 10}
            />
            <nav className="rv-pager" aria-label="Pages">
              <span className="rv-range">
                {at * perPage + 1}–{at * perPage + rows.length} of {filtered.length}
              </span>
              <button type="button" className="pg" aria-label="Previous page" disabled={at === 0} onClick={() => setPage(at - 1)}>
                <Icon name="chevronLeft" size={14} />
              </button>
              {pageList(at, pageCount).map((p) =>
                typeof p === "string" ? (
                  <span key={p} className="pg-gap" aria-hidden="true">
                    …
                  </span>
                ) : (
                  <button key={p} type="button" className="pg" aria-current={p === at ? "page" : undefined} onClick={() => setPage(p)}>
                    {p + 1}
                  </button>
                )
              )}
              <button type="button" className="pg" aria-label="Next page" disabled={at >= pageCount - 1} onClick={() => setPage(at + 1)}>
                <Icon name="chevronRight" size={14} />
              </button>
            </nav>
          </div>
        )}
      </section>
    </div>
  );
}
