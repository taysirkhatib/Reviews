import { useEffect, useMemo, useRef, useState } from "react";
import { answersOf, answersText } from "../../../../core/fields";
import Icon from "../../../../ui/Icon";
import { LOW_RATING_MAX } from "../../../../config/settings";
import { ORDER_TYPES, reviewTypeOf } from "../../../../config/orderTypes";
import { QUESTIONS, reasonsText } from "../../../../core/questions";
import { averageScore, formatAverage } from "../../../../core/format";
import { exportCsv } from "../../../exports/csv";
import { exportPdf } from "../../../exports/pdf";
import SelectMenu from "../../../shell/SelectMenu";
import StatBoxes, { change, perDay } from "../../components/StatBoxes";
import { describeTime } from "../../lib/timeFilter";
import { useBranchLabel } from "../../lib/branchLabel";
import { isLow } from "../../lib/stats";
import { DASHBOARD } from "../../../../errors";
import "./Reviews.css";

const STAR_FILTERS = [
  ["all", "All"],
  ["5", "5★"],
  ["4", "4★"],
  ["low", `≤ ${LOW_RATING_MAX}★`],
];
const PAGE_SIZES = [10, 20, 50, 100];
const FOLDED_MAX = 20; // folded days on one page, at most
// (a function: the questions can be reworded in Settings while the page is open)
const metricsOf = () => [{ key: "overall", label: "Overall" }, ...QUESTIONS];
// the "Order type" filter: which QR code a review came from (config/orderTypes.js); reviews without one count as
// in-house
const TYPE_ICONS = { inhouse: "store", takeaway: "bag" };
const matchesType = (review, filter) => filter === "all" || reviewTypeOf(review.order_type).key === filter;

function matchesStars(value, filter) {
  if (filter === "all") return true;
  if (filter === "low") return Boolean(value) && value <= LOW_RATING_MAX;
  return value === Number(filter);
}

// 4.0 and up gold, 3.0–3.9 grey, under 3 red
const toneOf = (score) => (score >= 4 ? "happy" : score >= 3 ? "okay" : "unhappy");

// "Today · Tue, Dec 15", "Yesterday · Mon, Dec 14", "Sun, Dec 13" (with the year when it isn't this one)
function dayTitle(iso) {
  const day = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const long = day.toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: day.getFullYear() === today.getFullYear() ? undefined : "numeric",
  });
  if (day.toDateString() === today.toDateString()) return `Today · ${long}`;
  if (day.toDateString() === yesterday.toDateString()) return `Yesterday · ${long}`;
  return long;
}
// "11:24"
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
// previous: the reviews of the period before (or null) and compare ("vs the 30 days before"), for the boxes on top.
//
// DAYS: the rows are split by day, each under a heading (date, count, average, happy / okay / unhappy bar) that
// folds and opens. At first only today is open (or the newest day, when today has no reviews yet); every other
// day starts folded. Pages count only
// the open reviews, and a day's heading always stays with its reviews.
export default function ReviewsTab({ reviews, time, initialFilter = null, branchScope = null, previous = null, compare = "" }) {
  const branchOf = useBranchLabel();
  const [query, setQuery] = useState("");
  const [metric, setMetric] = useState(initialFilter?.metric || "overall");
  const [stars, setStars] = useState(initialFilter?.stars || "all");
  const [withComment, setWithComment] = useState(initialFilter?.comment === "with");
  const [orderType, setOrderType] = useState("all");
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(10);
  const [message, setMessage] = useState("");
  const [exporting, setExporting] = useState(null); // "csv" | "pdf" while the button shows PREPARING
  const [exportOpen, setExportOpen] = useState(false);
  const exportMenu = useRef(null);
  const [dayOpen, setDayOpen] = useState({}); // day → "full" | "closed", once someone opens or folds it
  const [jumpTo, setJumpTo] = useState(null); // a day just opened / folded: go to the page with its heading

  const valueOf = (review) => (metric === "overall" ? review.overall : review[metric]);
  const q = query.trim().toLowerCase();
  // everything but the stars, so each star chip can show how many it would leave
  const base = useMemo(
    () =>
      reviews.filter(
        (r) =>
          matchesType(r, orderType) &&
          (!withComment || Boolean(r.comment)) &&
          (!q || [r.comment, r.contact_name, r.contact_phone, r.order_details, reasonsText(r), answersText(r)].some((text) => (text || "").toLowerCase().includes(q)))
      ),
    [reviews, withComment, q, orderType]
  );
  // the filter shows once reviews from the in-house / takeaway QR codes exist
  const filtered = useMemo(() => base.filter((r) => matchesStars(valueOf(r), stars)), [base, stars, metric]); // valueOf reads metric
  // the reviews by day, newest first (the list is newest first already)
  const days = useMemo(() => {
    const byDay = new Map();
    filtered.forEach((review) => {
      const key = new Date(review.created_at).toDateString();
      if (!byDay.has(key)) byDay.set(key, { key, title: dayTitle(review.created_at), rows: [] });
      byDay.get(key).rows.push(review);
    });
    return [...byDay.values()].map((day) => {
      const tones = day.rows.map((r) => toneOf(averageScore([r])));
      const share = (tone) => tones.filter((t) => t === tone).length / tones.length;
      return { ...day, avg: averageScore(day.rows), happy: share("happy"), okay: share("okay"), unhappy: share("unhappy") };
    });
  }, [filtered]);

  // what is on each page: day headings, open reviews, and "the rest of this day" buttons
  const pages = useMemo(() => {
    const entries = [];
    let n = 0;
    days.forEach((day, i) => {
      const state = dayOpen[day.key] || (i === 0 ? "full" : "closed"); // the newest day (today when it has reviews)
      const shown = state === "full" ? day.rows : [];
      entries.push({ kind: "day", day, state, shown: shown.length });
      shown.forEach((review) => entries.push({ kind: "row", review, n: n++, day }));
    });
    // a review sits on page floor(n / perPage); a heading goes with its first review, anything else with the
    // review before it. Folded days don't count, but a page holds at most FOLDED_MAX of them (long periods)
    let extra = 0;
    let cur = 0;
    let folded = 0;
    const onPage = (p) => {
      if (p !== cur) folded = 0;
      cur = p;
      return p;
    };
    entries.forEach((entry, i) => {
      const next = entries[i + 1];
      if (entry.kind === "row") entry.page = onPage(Math.floor(entry.n / perPage) + extra);
      else if (entry.kind === "day" && next?.kind === "row") entry.page = onPage(Math.floor(next.n / perPage) + extra);
      else if (entry.kind === "day") {
        if (folded >= FOLDED_MAX) {
          extra += 1;
          onPage(cur + 1);
        }
        folded += 1;
        entry.page = cur;
      } else entry.page = cur;
    });
    const list = Array.from({ length: cur + 1 }, () => []);
    entries.forEach((entry) => list[entry.page].push(entry));
    // a page that starts in the middle of a day repeats its heading
    list.forEach((items, p) => {
      if (p && items[0]?.kind === "row") items.unshift({ kind: "day", day: items[0].day, state: "full", more: true });
    });
    return { list, open: n };
  }, [days, dayOpen, perPage]);
  const pageCount = pages.list.length;
  const at = Math.min(page, pageCount - 1);
  const items = pages.list[at];
  const rows = items.filter((item) => item.kind === "row");
  const columns = branchOf ? 5 : 4;
  const filtersActive = metric !== "overall" || stars !== "all" || withComment || Boolean(q) || orderType !== "all";
  const filterKey = JSON.stringify([q, metric, stars, withComment, orderType, at, perPage]); // rows fade in when it changes

  // back to page 1, and to the first look of the days, whenever the filters change
  useEffect(() => {
    setPage(0);
    setDayOpen({});
  }, [q, metric, stars, withComment, orderType, perPage]);

  // after a day is opened or folded, show the page its heading is on
  useEffect(() => {
    if (!jumpTo) return;
    const p = pages.list.findIndex((list) => list.some((item) => item.kind === "day" && !item.more && item.day.key === jumpTo));
    if (p >= 0) setPage(p);
    setJumpTo(null);
  }, [jumpTo, pages]);

  function setDay(day, state) {
    setDayOpen((open) => ({ ...open, [day.key]: state }));
    setJumpTo(day.key);
  }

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
    setOrderType("all");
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
    setMessage(opened ? "" : DASHBOARD.popupBlocked);
    if (opened) flashExporting("pdf");
  }

  const avg = averageScore(filtered);
  const withText = filtered.filter((r) => r.comment).length;
  const today = new Date().toDateString();
  const writtenToday = filtered.filter((r) => r.comment && new Date(r.created_at).toDateString() === today).length;
  const low = filtered.filter(isLow);
  const toCall = low.filter((r) => !r.contacted).length;
  const boxes = [
    {
      key: "matching",
      label: "MATCHING",
      icon: "list",
      value: filtered.length,
      unit: filtersActive ? `of ${reviews.length}` : undefined,
      picture: { spark: perDay(filtered) },
      ...(filtersActive
        ? { note: "Click to clear the filters", onClick: clearFilters }
        : change(reviews.length, previous?.length, compare) || { note: "in this period" }),
    },
    {
      key: "average",
      label: "AVERAGE",
      icon: "star",
      tone: "gold",
      value: filtered.length ? formatAverage(avg) : "–",
      unit: "★",
      picture: { ring: avg / 5 },
      ...((!filtersActive && previous?.length && change(avg, averageScore(previous), compare, 1)) || { note: "out of 5" }),
    },
    {
      key: "comment",
      label: "WITH COMMENT",
      icon: "comments",
      value: withText,
      picture: { bar: filtered.length ? withText / filtered.length : 0 },
      note: writtenToday ? `${writtenToday} written today` : withComment ? "Click to show all again" : "Click to see only these",
      onClick: () => setWithComment((v) => !v),
      active: withComment,
    },
    {
      key: "low",
      label: `LOW (≤ ${LOW_RATING_MAX} ★)`,
      icon: "alert",
      tone: "red",
      value: low.length,
      picture: { bar: filtered.length ? low.length / filtered.length : 0 },
      note: toCall ? `${toCall} still to call` : "Everyone called back",
      noteTone: toCall ? "red" : "up",
    },
  ];

  return (
    <div className="reviews-tab">
      <StatBoxes label="Reviews in numbers" boxes={boxes} />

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
          <SelectMenu
            label="Order type"
            icon={TYPE_ICONS[orderType] || "layers"}
            value={orderType}
            options={[
              { value: "all", label: "All orders", icon: "layers", hint: "In-house, takeaway and delivery" },
              ...ORDER_TYPES.map((t) => ({
                value: t.key,
                label: t.label,
                icon: TYPE_ICONS[t.key] || "tag",
                hint: `${reviews.filter((r) => reviewTypeOf(r.order_type).key === t.key).length} reviews`,
              })),
            ]}
            onChange={setOrderType}
            active={orderType !== "all"}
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

        {filtered.length === 0 ? (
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
                  <th>Time</th>
                  {branchOf && <th>Branch</th>}
                  <th>Overall</th>
                  <th>Services</th>
                  <th>Comment</th>
                </tr>
              </thead>
              <tbody key={filterKey}>
                {items.map((item, i) => {
                  if (item.kind === "day") {
                    const { day, state } = item;
                    const open = state !== "closed";
                    return (
                      <tr key={`day-${day.key}${item.more ? "-more" : ""}`} className={`rv-dayrow ${state}`}>
                        <td colSpan={columns}>
                          <button
                            type="button"
                            className="rv-dayhead"
                            aria-expanded={open}
                            onClick={() => setDay(day, state === "full" ? "closed" : "full")}
                          >
                            <span className="rv-fold" aria-hidden="true">
                              <Icon name="chevronDown" size={14} />
                            </span>
                            <b>
                              {day.title}
                              {item.more && <small> · continued</small>}
                            </b>
                            <span className="rv-daycount">
                              {day.rows.length}{" "}
                              {day.rows.length === 1 ? "review" : "reviews"}
                            </span>
                            <em className={`rv-score ${toneOf(day.avg)}`}>{formatAverage(day.avg)}</em>
                            <span className="rv-split" aria-hidden="true">
                              {day.happy > 0 && <i className="happy" style={{ flexGrow: day.happy }} />}
                              {day.okay > 0 && <i className="okay" style={{ flexGrow: day.okay }} />}
                              {day.unhappy > 0 && <i className="unhappy" style={{ flexGrow: day.unhappy }} />}
                            </span>
                          </button>
                        </td>
                      </tr>
                    );
                  }
                  const { review } = item;
                  const score = averageScore([review]);
                  const rounded = Math.round(score);
                  return (
                    <tr key={review.id} style={{ animationDelay: `${Math.min(i, 12) * 25}ms` }}>
                      <td>
                        <b className="rv-day">{timeOf(review.created_at)}</b>
                        <small className={`rv-type ${reviewTypeOf(review.order_type).key}`}>
                          {reviewTypeOf(review.order_type).label}
                        </small>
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
                      {/* one line each: "What was wrong?", the comment, the order, the guest (bdi keeps Arabic text in order) */}
                      <td className={review.comment || reasonsText(review) || review.order_details || answersText(review) || review.contact_name || review.contact_phone ? "cmt" : "cmt none"}>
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
                        {answersOf(review).map(({ label, answer }, i) => (
                          <span className="rv-line rv-order" key={i}>
                            <b className="rv-label">{label}:</b> <bdi>{answer}</bdi>
                          </span>
                        ))}
                        {(review.contact_name || review.contact_phone) && (
                          <span className="rv-line rv-order">
                            <b className="rv-label">Guest:</b>{" "}
                            <bdi>{[review.contact_name, review.contact_phone].filter(Boolean).join(" · ")}</bdi>
                          </span>
                        )}
                        {!review.comment && !reasonsText(review) && !review.order_details && !answersText(review) && !review.contact_name && !review.contact_phone && "No comment"}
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
                {rows.length
                  ? `${rows[0].n + 1}–${rows[rows.length - 1].n + 1} of ${pages.open} shown · ${filtered.length} in all`
                  : `${days.length} days · ${filtered.length} reviews`}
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
