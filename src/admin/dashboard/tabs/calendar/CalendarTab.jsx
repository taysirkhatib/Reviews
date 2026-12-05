import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Icon from "../../../../ui/Icon";
import { LOW_RATING_MAX } from "../../../../config/settings";
import { QUESTIONS } from "../../../../config/questions";
import { REVIEWS_LIMIT as MAX_ROWS, getReviews, onNewReview, onReviewsDeleted } from "../../../../core/reviews";
import { average, averageScore, formatAverage } from "../../../../core/format";
import { toIsoDay } from "../../lib/timeFilter";
import useDelayed from "../../hooks/useDelayed";
import { CalendarSkeleton } from "../../components/Skeleton";
import DayDetails from "./DayDetails";
import "./Calendar.css";

const REFRESH_MS = 60000; // also re-checks for new reviews, in case Realtime isn't switched on
const monthCache = new Map(); // "branch|month start (ms)" → its reviews, kept while the dashboard is open
const cacheKey = (branchId, month) => `${branchId || "all"}|${month.getTime()}`;

// Forget every loaded month when reviews are deleted (Settings > Clear Data).
onReviewsDeleted(() => monthCache.clear());
const WEEKDAYS = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i)); // Mon 1 Jan 2024 → Sun

const monthStart = (date) => new Date(date.getFullYear(), date.getMonth(), 1);
const addMonths = (date, n) => new Date(date.getFullYear(), date.getMonth() + n, 1);
const shortName = (question) => question.short || question.label;
const weekdayShort = (date) => date.toLocaleDateString([], { weekday: "short" });
const dayLabel = (date) => date.toLocaleDateString([], { month: "short", day: "numeric" });

// One day's (or month's) numbers: average of every service answer, each service's average
// (best first), the best / lowest service, and how many reviews had a low rating.
export function dayStats(rows) {
  if (!rows.length) return null;
  const services = QUESTIONS.map((question) => ({ question, avg: average(rows, question.key) }))
    .filter((s) => s.avg)
    .sort((a, b) => b.avg - a.avg);
  const best = services[0];
  const worst = services[services.length - 1];
  return {
    count: rows.length,
    avg: averageScore(rows),
    services,
    best,
    worst,
    allEqual: !best || best.avg - worst.avg < 0.05,
    low: rows.filter((r) => QUESTIONS.some((q) => r[q.key] && r[q.key] <= LOW_RATING_MAX)).length,
  };
}

// Card colour: gold for great days, a soft red edge for weak ones.
const tone = (avg) => (avg >= 4.5 ? "good" : avg <= LOW_RATING_MAX + 0.5 ? "bad" : "");

// CALENDAR: one card per day of the month. Past days keep their final numbers; today's card glows and
// updates on its own as reviews come in; future days wait with the service names. Has its own month picker.
// branchId: one branch, or null for every branch the account may see.
export default function CalendarTab({ branchId = null }) {
  const [now, setNow] = useState(() => new Date());
  const [month, setMonth] = useState(() => monthStart(new Date()));
  const [reviews, setReviews] = useState(() => monthCache.get(cacheKey(branchId, monthStart(new Date()))) || []);
  const [loading, setLoading] = useState(() => !monthCache.has(cacheKey(branchId, monthStart(new Date()))));
  const showSkeleton = useDelayed(loading);
  const [error, setError] = useState("");
  const [openKey, setOpenKey] = useState(null);
  const request = useRef(0);
  const todayCard = useRef(null);
  const scrolledToToday = useRef(false);
  const closeDay = useCallback(() => setOpenKey(null), []);

  const thisMonth = monthStart(now).getTime();
  const isCurrent = month.getTime() === thisMonth;
  const todayKey = toIsoDay(now);

  const load = useCallback(
    async (silent = false) => {
      const id = ++request.current;
      if (!silent) setLoading(true);
      const { data, error: loadError } = await getReviews(month.toISOString(), addMonths(month, 1).toISOString(), branchId);
      if (id !== request.current) return; // another month was picked meanwhile
      if (!loadError) {
        monthCache.set(cacheKey(branchId, month), data || []);
        setReviews(data || []);
        setError("");
      } else if (!silent) setError(loadError.message);
      setLoading(false);
    },
    [month, branchId]
  );

  // A month opened before shows at once from memory (the current month is then re-checked quietly).
  useEffect(() => {
    const cached = monthCache.get(cacheKey(branchId, month));
    if (!cached) {
      load();
      return;
    }
    setReviews(cached);
    setLoading(false);
    setError("");
    if (month.getTime() === monthStart(new Date()).getTime()) load(true);
  }, [month, load, branchId]);

  // Every minute: move "today" along and re-check the current month for new reviews.
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
      if (isCurrent) load(true);
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [isCurrent, load]);

  // Instant updates: add each new review as soon as it is saved.
  useEffect(() => {
    if (!isCurrent) return undefined;
    return onNewReview((review) => {
      if (new Date(review.created_at) < month || (branchId && review.branch_id !== branchId)) return;
      setReviews((prev) => {
        if (prev.some((r) => r.id === review.id)) return prev;
        const next = [review, ...prev];
        monthCache.set(cacheKey(branchId, month), next);
        return next;
      });
      setNow(new Date());
    });
  }, [isCurrent, month, branchId]);

  // When the month rolls over while it's open, follow it to the new month.
  const lastThisMonth = useRef(thisMonth);
  useEffect(() => {
    if (lastThisMonth.current === thisMonth) return;
    setMonth((m) => (m.getTime() === lastThisMonth.current ? new Date(thisMonth) : m));
    lastThisMonth.current = thisMonth;
  }, [thisMonth]);

  // Phones: bring today's card into view once.
  useEffect(() => {
    if (loading || scrolledToToday.current || !todayCard.current) return;
    scrolledToToday.current = true;
    if (window.matchMedia("(max-width: 900px)").matches) {
      todayCard.current.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [loading]);

  const days = useMemo(() => {
    const byDay = new Map();
    reviews.forEach((review) => {
      const key = toIsoDay(new Date(review.created_at));
      if (!byDay.has(key)) byDay.set(key, []);
      byDay.get(key).push(review);
    });
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return Array.from({ length: count }, (_, i) => {
      const date = new Date(month.getFullYear(), month.getMonth(), i + 1);
      const key = toIsoDay(date);
      const rows = byDay.get(key) || [];
      return { date, key, rows, stats: dayStats(rows) };
    });
  }, [reviews, month]);

  const monthStats = dayStats(reviews);
  const rated = days.filter((d) => d.stats);
  const bestDay = rated.reduce((best, d) => (!best || d.stats.avg > best.stats.avg ? d : best), null);
  const worstDay = rated.reduce((worst, d) => (!worst || d.stats.avg < worst.stats.avg ? d : worst), null);
  const openDay = days.find((d) => d.key === openKey && d.stats);
  const leadingBlanks = (month.getDay() + 6) % 7; // Monday-first weeks

  function renderDay(day) {
    const { stats } = day;
    const isToday = day.key === todayKey;
    const future = day.key > todayKey;
    const classes = ["cal-day", stats && tone(stats.avg), !stats && (future ? "future" : "no-reviews"), isToday && "today"]
      .filter(Boolean)
      .join(" ");
    const shared = { className: classes, ref: isToday ? todayCard : undefined, "aria-current": isToday ? "date" : undefined };
    const top = (
      <div className="cal-top">
        <span className="cal-num">
          {day.date.getDate()}
          <small className="cal-wd">{weekdayShort(day.date)}</small>
        </span>
        {stats && <span className="cal-count">{stats.count} {stats.count === 1 ? "review" : "reviews"}</span>}
      </div>
    );

    if (!stats) {
      return (
        <div key={day.key} {...shared}>
          {top}
          <div className="cal-avg none">–</div>
          {future ? (
            QUESTIONS.map((q) => (
              <div className="cal-svc" key={q.key}>
                <span>{shortName(q)}</span>
                <span>–</span>
              </div>
            ))
          ) : (
            <div className="cal-none">{isToday ? "No reviews yet" : "No reviews"}</div>
          )}
        </div>
      );
    }

    return (
      <button type="button" key={day.key} {...shared} onClick={() => setOpenKey(day.key)}>
        {top}
        <div className="cal-avg">
          {formatAverage(stats.avg)}
          <i>★</i>
        </div>
        {stats.allEqual ? (
          <div className="cal-svc">
            <span>All equal</span>
            <b>{formatAverage(stats.best ? stats.best.avg : stats.avg)}</b>
          </div>
        ) : (
          <>
            <div className="cal-svc">
              <span>
                <em className="cal-up">▲</em> {shortName(stats.best.question)}
              </span>
              <b>{formatAverage(stats.best.avg)}</b>
            </div>
            <div className="cal-svc">
              <span>
                <em className="cal-down">▼</em> {shortName(stats.worst.question)}
              </span>
              <b>{formatAverage(stats.worst.avg)}</b>
            </div>
          </>
        )}
      </button>
    );
  }

  return (
    <>
      <section className="panel full panel-gap cal">
        <div className="cal-head">
          <h3>DAILY CALENDAR</h3>
          <div className="cal-nav">
            {!isCurrent && (
              <button className="tbtn" onClick={() => setMonth(new Date(thisMonth))}>THIS MONTH</button>
            )}
            <button className="tbtn theme-btn" aria-label="Previous month" onClick={() => setMonth((m) => addMonths(m, -1))}>
              <Icon name="chevronLeft" size={16} />
            </button>
            <span className="cal-month">{month.toLocaleDateString([], { month: "long", year: "numeric" })}</span>
            <button
              className="tbtn theme-btn"
              aria-label="Next month"
              disabled={isCurrent}
              onClick={() => setMonth((m) => addMonths(m, 1))}
            >
              <Icon name="chevronRight" size={16} />
            </button>
          </div>
        </div>
        {monthStats && !loading && (
          <div className="cal-summary">
            <span>
              Month average <b>{formatAverage(monthStats.avg)} ★</b>
            </span>
            <span>
              <b>{monthStats.count}</b> reviews
            </span>
            
          </div>
        )}
        {reviews.length >= MAX_ROWS && (
          <p className="msg">This month has over {MAX_ROWS} reviews; only the newest {MAX_ROWS} are counted.</p>
        )}

        {loading ? (
          showSkeleton && <CalendarSkeleton />
        ) : error ? (
          <div className="load-failed">
            <p className="msg">
              Couldn't load this month. Check the internet connection and try again.
              <br />
              <span className="muted">{error}</span>
            </p>
            <button className="tbtn" onClick={() => load()}>TRY AGAIN</button>
          </div>
        ) : (
          <div className="cal-grid">
            {WEEKDAYS.map((date) => (
              <div className="cal-wdh" key={date.getDay()}>
                {weekdayShort(date)}
              </div>
            ))}
            {Array.from({ length: leadingBlanks }, (_, i) => (
              <div className="cal-blank" key={`blank-${i}`} />
            ))}
            {days.map(renderDay)}
          </div>
        )}
      </section>
      {openDay && <DayDetails day={openDay} onClose={closeDay} />}
    </>
  );
}
