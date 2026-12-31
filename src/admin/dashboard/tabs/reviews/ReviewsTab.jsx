import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { answersOf, answersText } from "../../../../core/fields";
import Icon from "../../../../ui/Icon";
import { LOW_RATING_MAX } from "../../../../config/settings";
import { ORDER_TYPES, reviewTypeOf, typeChoices } from "../../../../core/orderTypes";
import { QUESTIONS, reasonsText } from "../../../../core/questions";
import { averageScore, formatAverage } from "../../../../core/format";
import { getAllReviewRows } from "../../../../core/reviews";
import { exportCsv } from "../../../exports/csv";
import { exportPdf } from "../../../exports/pdf";
import SelectMenu from "../../../shell/SelectMenu";
import StatBoxes, { change } from "../../components/StatBoxes";
import DashboardSkeleton, { Bone } from "../../components/Skeleton";
import useDelayed from "../../hooks/useDelayed";
import useDebounced from "../../hooks/useDebounced";
import { describeTime, toIsoDay } from "../../lib/timeFilter";
import { useBranchLabel } from "../../lib/branchLabel";
import { avgOf } from "../../lib/summary";
import { prefetch, useQuery } from "../../lib/queryCache";
import { reviewTotals, slicesQuery } from "../../lib/listQueries";
import { DASHBOARD } from "../../../../errors";
import FollowUpDetails from "../followup/FollowUpDetails";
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
// the "Order type" filter: which QR code a review came from, and takeaway or delivery (core/orderTypes.js); reviews without
// one count as in-house
const TYPE_ICONS = { inhouse: "store", takeaway: "layers", pickup: "bag", delivery: "scooter" };
const iso = (date) => (date ? date.toISOString() : null);

// The filters as the database takes them (supabase/dashboard.sql); the same object for the same choices, so a
// page kept or warmed up is found again.
const filtersOf = ({ search = "", metric = "overall", stars = "all", withComment = false, orderType = "all" } = {}) => ({
  search,
  metric,
  stars,
  comment: withComment,
  type: orderType,
});
// A total's average: every question answer, or the overall ratings when there are none (like averageScore()).
const averageOf = (g) => (g.ans_n ? g.ans_sum / g.ans_n : g.ov_n ? g.ov_sum / g.ov_n : 0);

// 4.0 and up gold, 3.0–3.9 grey, under 3 red
const toneOf = (score) => (score >= 4 ? "happy" : score >= 3 ? "okay" : "unhappy");

// "Today · Tue, Dec 15", "Yesterday · Mon, Dec 14", "Sun, Dec 13" (with the year when it isn't this one)
function dayTitle(date) {
  const day = new Date(date);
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

// The days of the totals ({ day, n, ans_sum, ans_n, ov_sum, ov_n, tones }, newest first) as the list's headings.
const daysOf = (totals) =>
  (totals?.days || []).map((d) => {
    const date = new Date(`${d.day}T00:00:00`);
    return { key: d.day, title: dayTitle(date), n: d.n, avg: averageOf(d), happy: d.tones[0] / d.n, okay: d.tones[1] / d.n, unhappy: d.tones[2] / d.n };
  });

// What is on each page: day headings and open reviews (as slots: the n-th review of the open ones, the j-th of its
// day). A review sits on page floor(n / perPage); a heading goes with its first review. Folded days don't count,
// but a page holds at most FOLDED_MAX of them (long periods). At first only the newest day is open (today when it
// has reviews); dayOpen: day → "full" | "closed", once someone opens or folds it.
function buildPages(days, dayOpen, perPage) {
  const entries = [];
  let n = 0;
  days.forEach((day, i) => {
    const state = dayOpen[day.key] || (i === 0 ? "full" : "closed");
    entries.push({ kind: "day", day, state });
    if (state === "full") for (let j = 0; j < day.n; j++) entries.push({ kind: "row", n: n++, j, day });
  });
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
    else if (next?.kind === "row") entry.page = onPage(Math.floor(next.n / perPage) + extra);
    else {
      if (folded >= FOLDED_MAX) {
        extra += 1;
        onPage(cur + 1);
      }
      folded += 1;
      entry.page = cur;
    }
  });
  const list = Array.from({ length: cur + 1 }, () => []);
  entries.forEach((entry) => list[entry.page].push(entry));
  // a page that starts in the middle of a day repeats its heading
  list.forEach((items, p) => {
    if (p && items[0]?.kind === "row") items.unshift({ kind: "day", day: items[0].day, state: "full", more: true });
  });
  return { list, open: n };
}

// The reviews a page needs, day by day: [{ day, skip, take }].
function slicesOf(items) {
  const slices = [];
  items.forEach((item) => {
    if (item.kind !== "row") return;
    const last = slices[slices.length - 1];
    if (last && last.day === item.day.key) last.take += 1;
    else slices.push({ day: item.day.key, skip: item.j, take: 1 });
  });
  return slices;
}

// The dashboard warms up Reviews' first look (no filters, 10 a page) once Overview is on screen.
export function prefetchReviews(range, branchId) {
  const filters = filtersOf();
  const totals = reviewTotals(range, branchId, filters);
  prefetch(totals.key, totals.fetch).then((result) => {
    if (!result?.data) return;
    const page = slicesQuery(range, branchId, filters, slicesOf(buildPages(daysOf(result.data), {}, 10).list[0] || []));
    if (page.key) prefetch(page.key, page.fetch);
  });
}

// REVIEWS: every review in the chosen time (top filter), searchable and filtered by question, stars and comment.
// The database searches, filters and counts (supabase/dashboard.sql); only the reviews on this page are loaded.
// EXPORT makes a CSV file or a PDF report of every review matching the filters (not just this page), loading
// them only then. range / branchId: what the dashboard shows.
// initialFilter: filters to open with ({ comment: "with" } from "See all comments", { metric, stars }…).
// branchScope: which branch these are ("Downtown", "All branches"), for the PDF; null with one branch.
// previous: the totals of the period before (dashboard_stats, or null) and compare ("vs the 30 days before"), for
// the boxes on top. A click on a review opens its details, as in Follow-up but without "Mark as contacted".
//
// DAYS: the rows are split by day, each under a heading (date, count, average, happy / okay / unhappy bar) that
// folds and opens. At first only today is open (or the newest day, when today has no reviews yet); every other
// day starts folded. Pages count only
// the open reviews, and a day's heading always stays with its reviews.
export default function ReviewsTab({ range, branchId = null, time, initialFilter = null, branchScope = null, previous = null, compare = "" }) {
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
  const [opened, setOpened] = useState(null); // the review whose details show
  const closeDetails = useCallback(() => setOpened(null), []);
  const [jumpTo, setJumpTo] = useState(null); // a day just opened / folded: go to the page with its heading

  const q = useDebounced(query.trim().toLowerCase(), 300);
  const filters = useMemo(() => filtersOf({ search: q, metric, stars, withComment, orderType }), [q, metric, stars, withComment, orderType]);
  const totalsQuery = reviewTotals(range, branchId, filters);
  const totals = useQuery(totalsQuery.key, totalsQuery.fetch);
  const sum = totals.data; // the period's numbers (the last ones shown, while new filters load)
  const days = useMemo(() => daysOf(sum), [sum]);
  const pages = useMemo(() => buildPages(days, dayOpen, perPage), [days, dayOpen, perPage]);
  const pageCount = pages.list.length;
  const at = Math.min(page, pageCount - 1);
  const items = pages.list[at];
  const pageQuery = slicesQuery(range, branchId, filters, totals.previous ? [] : slicesOf(items));
  const pageRows = useQuery(pageQuery.key, pageQuery.fetch);
  const rows = items.filter((item) => item.kind === "row");
  // the reviews on this page, in the order of its rows (null while a new page loads; while new filters load, the
  // page shown before stays, dimmed)
  const loaded = pageRows.previous && !totals.previous ? null : pageRows.data;
  const details = opened && (loaded?.find((r) => r.id === opened.id) || opened); // (a newer review may push it off this page)
  const dim = totals.previous || (pageQuery.key && pageRows.previous);
  // the next page is warmed up once this one is here, so NEXT opens at once
  const next = !dim && loaded && at + 1 < pageCount ? slicesQuery(range, branchId, filters, slicesOf(pages.list[at + 1])) : null;
  useEffect(() => {
    if (next?.key) prefetch(next.key, next.fetch);
  }, [next?.key]); // eslint-disable-line react-hooks/exhaustive-deps
  const showSkeleton = useDelayed(!sum && !totals.error);
  const columns = branchOf ? 5 : 4;
  const filtersActive = metric !== "overall" || stars !== "all" || withComment || Boolean(query.trim()) || orderType !== "all";
  const filterKey = JSON.stringify([q, metric, stars, withComment, orderType, at, perPage]); // rows fade in when it changes

  // back to page 1, and to the first look of the days, whenever the filters change
  useEffect(() => {
    setPage(0);
    setDayOpen({});
  }, [q, metric, stars, withComment, orderType, perPage, range, branchId]);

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

  // Every matching review (not just this page), loaded only now; "PREPARING…" shows on the button meanwhile.
  function allMatching() {
    return getAllReviewRows(iso(range.from), iso(range.to), branchId, filters, ORDER_TYPES[0].key).then(({ data, error }) => {
      if (error) {
        console.error("BLEND: couldn't load the reviews to export", error);
        setMessage(DASHBOARD.exportFailed);
      }
      return data;
    });
  }

  async function handleExport(kind) {
    setExportOpen(false);
    setMessage("");
    setExporting(kind);
    if (kind === "csv") {
      const list = await allMatching();
      if (list) exportCsv(list, "", branchOf);
      setExporting(null);
      return;
    }
    // the report tab must open straight from the click, or browsers block it: it fills in once the reviews are here
    const loading = allMatching();
    const opened = exportPdf(
      loading,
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
    if (!opened) setMessage(DASHBOARD.popupBlocked);
    await loading;
    setExporting(null);
  }

  if (!sum) {
    if (totals.error) {
      return (
        <div className="load-failed">
          <p className="msg">{DASHBOARD.loadFailed}</p>
          <button className="tbtn" onClick={totals.reload}>TRY AGAIN</button>
        </div>
      );
    }
    return showSkeleton ? <DashboardSkeleton view="reviews" /> : null;
  }

  const matching = sum.all.n;
  const avg = averageOf(sum.all);
  const withText = sum.all.comments;
  const writtenToday = sum.all.comments_today;
  const lowCount = sum.all.low;
  const toCall = sum.all.pending;
  // reviews per day for the last 10 days up to today (oldest first), the MATCHING box's bars
  const perDayN = new Map(days.map((d) => [d.key, d.n]));
  const spark = Array.from({ length: 10 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (9 - i));
    return perDayN.get(toIsoDay(d)) || 0;
  });
  const boxes = [
    {
      key: "matching",
      label: "MATCHING",
      icon: "list",
      value: matching,
      unit: filtersActive ? `of ${sum.total}` : undefined,
      picture: { spark },
      ...(filtersActive
        ? { note: "Click to clear the filters", onClick: clearFilters }
        : change(sum.total, previous?.all.n, compare) || { note: "in this period" }),
    },
    {
      key: "average",
      label: "AVERAGE",
      icon: "star",
      tone: "gold",
      value: matching ? formatAverage(avg) : "–",
      unit: "★",
      picture: { ring: avg / 5 },
      ...((!filtersActive && previous?.all.n && change(avg, avgOf(previous.all), compare, 1)) || { note: "out of 5" }),
    },
    {
      key: "comment",
      label: "WITH COMMENT",
      icon: "comments",
      value: withText,
      picture: { bar: matching ? withText / matching : 0 },
      note: writtenToday ? `${writtenToday} written today` : withComment ? "Click to show all again" : "Click to see only these",
      onClick: () => setWithComment((v) => !v),
      active: withComment,
    },
    {
      key: "low",
      label: `LOW (≤ ${LOW_RATING_MAX} ★)`,
      icon: "alert",
      tone: "red",
      value: lowCount,
      picture: { bar: matching ? lowCount / matching : 0 },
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
          {ORDER_TYPES.length > 1 && (
            <SelectMenu
              label="Order type"
              icon={TYPE_ICONS[orderType] || "layers"}
              value={orderType}
              options={[
                { value: "all", label: "All orders", icon: "layers", hint: ORDER_TYPES.map((t) => t.label).join(" and ") },
                ...typeChoices(sum.types).map((t) => ({
                  value: t.key,
                  label: t.label,
                  icon: TYPE_ICONS[t.key] || "tag",
                  hint: `${t.n} reviews`,
                })),
              ]}
              onChange={setOrderType}
              active={orderType !== "all"}
            />
          )}
          <div className="seg-group" role="group" aria-label="Stars">
            {STAR_FILTERS.map(([value, label]) => (
              <button key={value} type="button" className="seg-btn" aria-pressed={stars === value} onClick={() => setStars(value)}>
                {label}
                <small>{sum.stars[value]}</small>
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
              disabled={matching === 0 || Boolean(exporting)}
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
                    <small>For Excel / Google Sheets · {matching} reviews</small>
                  </span>
                </button>
                <button role="menuitem" onClick={() => handleExport("pdf")}>
                  <Icon name="chart" size={16} />
                  <span>
                    PDF report
                    <small>With the filters written on top · {matching} reviews</small>
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
        {message && <p className="msg">{message}</p>}

        {matching === 0 ? (
          <p className="msg rv-empty">
            No reviews match these filters.{" "}
            {filtersActive && (
              <button type="button" className="lnk" onClick={clearFilters}>
                CLEAR FILTERS
              </button>
            )}
          </p>
        ) : (
          <div className={dim ? "tbl rv-table stale" : "tbl rv-table"} aria-busy={Boolean(dim)}>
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
                              {day.n} {day.n === 1 ? "review" : "reviews"}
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
                  const review = loaded && loaded[rows.indexOf(item)];
                  if (!review) {
                    return (
                      <tr key={`slot-${item.day.key}-${item.j}`} className="rv-sk" aria-hidden="true">
                        <td><Bone w={48} h={11} /></td>
                        {branchOf && <td><Bone w={70} h={11} /></td>}
                        <td><Bone w={70} h={11} /></td>
                        <td><Bone w={150} h={11} /></td>
                        <td><Bone w="70%" h={11} /></td>
                      </tr>
                    );
                  }
                  const score = averageScore([review]);
                  const rounded = Math.round(score);
                  const type = reviewTypeOf(review.order_type);
                  return (
                    <tr
                      key={review.id}
                      className="rv-row"
                      style={{ animationDelay: `${Math.min(i, 12) * 25}ms` }}
                      tabIndex={0}
                      aria-haspopup="dialog"
                      onClick={() => setOpened(review)}
                      onKeyDown={(event) => event.key === "Enter" && setOpened(review)}
                    >
                      <td>
                        <b className="rv-day">{timeOf(review.created_at)}</b>
                        {type && <small className={`rv-type ${type.key}`}>{type.label}</small>}{" "}
                        {review.table_name && <small className="rv-type">{review.table_name}</small>}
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

        {matching > 0 && (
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
                  ? `${rows[0].n + 1}–${rows[rows.length - 1].n + 1} of ${pages.open} shown · ${matching} in all`
                  : `${days.length} days · ${matching} reviews`}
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
      {details && <FollowUpDetails review={details} onClose={closeDetails} />}
    </div>
  );
}
