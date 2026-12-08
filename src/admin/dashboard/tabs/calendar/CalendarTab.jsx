import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Icon from "../../../../ui/Icon";
import { QUESTIONS } from "../../../../core/questions";
import { REVIEWS_LIMIT as MAX_ROWS, getReviews, onNewReview, onReviewsDeleted } from "../../../../core/reviews";
import { average, averageScore, formatAverage } from "../../../../core/format";
import { toIsoDay } from "../../lib/timeFilter";
import useDelayed from "../../hooks/useDelayed";
import useMedia from "../../hooks/useMedia";
import { isLow } from "../../lib/stats";
import { CalendarSkeleton } from "../../components/Skeleton";
import DayDetails, { DayBody, TONES, toneOf } from "./DayDetails";
import "./Calendar.css";

const REFRESH_MS = 60000; // also re-checks for new reviews, in case Realtime isn't switched on (not while hidden)
const monthCache = new Map(); // "branch|month start (ms)" → its reviews, kept while the dashboard is open
const cacheKey = (branchId, month) => `${branchId || "all"}|${month.getTime()}`;

// Forget every loaded month when reviews are deleted (Settings > Clear Data).
onReviewsDeleted(() => monthCache.clear());
const WEEKDAYS = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i)); // Mon 1 Jan 2024 → Sun

const monthStart = (date) => new Date(date.getFullYear(), date.getMonth(), 1);
const addMonths = (date, n) => new Date(date.getFullYear(), date.getMonth() + n, 1);
const shortName = (question) => question.short || question.label;
const weekdayShort = (date) => date.toLocaleDateString([], { weekday: "short" });
const tileDate = (date) => date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
const daysText = (n) => (n === 0 ? "no days" : n === 1 ? "1 day" : `${n} days`);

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
    low: rows.filter(isLow).length,
  };
}

// CALENDAR: one card per day of the month, coloured by its average (five bands, explained in a key on one
// line; click a band to light up only those days). Past days keep their final numbers; today's card glows
// and updates on its own as reviews come in; future days wait, empty. On top, the month in
// five tiles (average, best and weakest day, best service, the one that needs work). Wide screens show the
// picked day (today by default, live) in a side panel; phones open it in a popup. Has its own month picker.
// branchId: one branch, or null for every branch the account may see.
export default function CalendarTab({ branchId = null }) {
  const [now, setNow] = useState(() => new Date());
  const [month, setMonth] = useState(() => monthStart(new Date()));
  const [reviews, setReviews] = useState(() => monthCache.get(cacheKey(branchId, monthStart(new Date()))) || []);
  const [loading, setLoading] = useState(() => !monthCache.has(cacheKey(branchId, monthStart(new Date()))));
  const showSkeleton = useDelayed(loading);
  const [error, setError] = useState("");
  const [truncated, setTruncated] = useState(false); // the month holds more than MAX_ROWS reviews
  const [openKey, setOpenKey] = useState(null); // phones: the day popup
  const [pickedKey, setPickedKey] = useState(null); // wide screens: the day in the side panel (null: today)
  const [band, setBand] = useState(-1); // the colour picked in the key (-1: none)
  const [fresh, setFresh] = useState(() => new Set()); // reviews that arrived while the page was open
  const [flash, setFlash] = useState(0); // counts today's new reviews, to replay "+1 new review"
  const wide = useMedia("(min-width: 1001px)");
  const request = useRef(0);
  const todayCard = useRef(null);
  const scrolledToToday = useRef(false);
  const closeDay = useCallback(() => setOpenKey(null), []);
  const goMonth = (next) => {
    setMonth(next);
    setPickedKey(null);
    setBand(-1);
  };

  const thisMonth = monthStart(now).getTime();
  const isCurrent = month.getTime() === thisMonth;
  const todayKey = toIsoDay(now);

  const load = useCallback(
    async (silent = false) => {
      const id = ++request.current;
      if (!silent) setLoading(true);
      const { data, error: loadError, truncated: cut } = await getReviews(month.toISOString(), addMonths(month, 1).toISOString(), branchId);
      if (id !== request.current) return; // another month was picked meanwhile
      if (!loadError) {
        setTruncated(cut);
        monthCache.set(cacheKey(branchId, month), data || []);
        setReviews(data || []);
        setError("");
      } else if (!silent) {
        console.error("BLEND: couldn't load the month", loadError); // the screen shows a plain message
        setError(loadError.message);
      }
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
    setTruncated(cached.length >= MAX_ROWS);
    setLoading(false);
    setError("");
    if (month.getTime() === monthStart(new Date()).getTime()) load(true);
  }, [month, load, branchId]);

  // Every minute: move "today" along and re-check the current month for new reviews.
  useEffect(() => {
    const tick = () => {
      if (document.hidden) return;
      setNow(new Date());
      if (isCurrent) load(true);
    };
    const timer = setInterval(tick, REFRESH_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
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
      setFresh((prev) => new Set(prev).add(review.id));
      if (toIsoDay(new Date(review.created_at)) === toIsoDay(new Date())) setFlash((n) => n + 1);
      setNow(new Date());
    });
  }, [isCurrent, month, branchId]);

  // When the month rolls over while it's open, follow it to the new month (if the old one was showing).
  const lastThisMonth = useRef(thisMonth);
  useEffect(() => {
    const before = lastThisMonth.current; // read now: the updater below runs later
    if (before === thisMonth) return;
    lastThisMonth.current = thisMonth;
    setMonth((m) => (m.getTime() === before ? new Date(thisMonth) : m));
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

  // counted from the month's own days: for one render after a month change, `reviews` still holds the old month
  const monthStats = useMemo(() => dayStats(days.flatMap((d) => d.rows)), [days]);
  const rated = days.filter((d) => d.stats);
  const bestDay = rated.reduce((best, d) => (!best || d.stats.avg > best.stats.avg ? d : best), null);
  const worstDay = rated.reduce((worst, d) => (!worst || d.stats.avg < worst.stats.avg ? d : worst), null);
  const openDay = days.find((d) => d.key === openKey && d.stats);
  // the side panel: the day picked, else today, else (a past month) its last day with reviews
  const defaultDay = isCurrent ? days.find((d) => d.key === todayKey) : rated[rated.length - 1] || null;
  const panelDay = (pickedKey && days.find((d) => d.key === pickedKey && d.stats)) || defaultDay;
  const pickDay = (day) => {
    if (!wide) return setOpenKey(day.key);
    setPickedKey(day === defaultDay ? null : day.key);
    setFlash(0);
  };
  const bandDays = TONES.map((_, i) => rated.filter((d) => toneOf(d.stats.avg) === i).length);
  const services = monthStats ? monthStats.services : [];
  const topService = services[0];
  const lowService = services[services.length - 1];
  const leadingBlanks = (month.getDay() + 6) % 7; // Monday-first weeks

  function renderDay(day) {
    const { stats } = day;
    const isToday = day.key === todayKey;
    const future = day.key > todayKey;
    const t = stats ? toneOf(stats.avg) : -1;
    const picked = wide && stats && !isToday && panelDay && panelDay.key === day.key;
    const classes = [
      "cal-day",
      stats && `t-${TONES[t].id}`,
      !stats && (future ? "future" : "no-reviews"),
      isToday && "today",
      picked && "sel",
      band >= 0 && t !== band && "dim",
    ]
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
          {!future && <div className="cal-none">{isToday ? "No reviews yet" : "No reviews"}</div>}
        </div>
      );
    }

    return (
      <button
        type="button"
        key={day.key}
        {...shared}
        aria-pressed={wide ? Boolean(picked || (isToday && panelDay === day)) : undefined}
        aria-label={`${day.date.toLocaleDateString([], { month: "long", day: "numeric" })}: ${formatAverage(stats.avg)} average, ${TONES[t].name} day, ${stats.count} ${stats.count === 1 ? "review" : "reviews"}`}
        onClick={() => pickDay(day)}
      >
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
              <button className="tbtn" onClick={() => goMonth(new Date(thisMonth))}>THIS MONTH</button>
            )}
            <button className="tbtn theme-btn" aria-label="Previous month" onClick={() => goMonth(addMonths(month, -1))}>
              <Icon name="chevronLeft" size={16} />
            </button>
            <span className="cal-month">{month.toLocaleDateString([], { month: "long", year: "numeric" })}</span>
            <button
              className="tbtn theme-btn"
              aria-label="Next month"
              disabled={isCurrent}
              onClick={() => goMonth(addMonths(month, 1))}
            >
              <Icon name="chevronRight" size={16} />
            </button>
          </div>
        </div>
        {monthStats && bestDay && !loading && !error && (
          <div className="cal-tiles">
            <div className="cal-tile">
              <span className="cal-tile-label">MONTH AVERAGE</span>
              <span className="cal-tile-value">
                {formatAverage(monthStats.avg)} <i>★</i>
              </span>
              <span className="cal-tile-sub">
                {monthStats.count} {monthStats.count === 1 ? "review" : "reviews"} · {isCurrent ? "so far" : "whole month"}
              </span>
            </div>
            {[
              ["BEST DAY", bestDay],
              ["WEAKEST DAY", worstDay],
            ].map(([label, day]) => {
              const tone = TONES[toneOf(day.stats.avg)];
              return (
                <button type="button" className="cal-tile" key={label} aria-label={`${label}: ${tileDate(day.date)}. Open it`} onClick={() => pickDay(day)}>
                  <span className="cal-tile-label">{label}</span>
                  <span className="cal-tile-value">{tileDate(day.date)}</span>
                  <span className="cal-tile-sub">
                    <span className={`cal-swatch t-${tone.id}`} aria-hidden="true" />
                    {formatAverage(day.stats.avg)} ★ · {tone.name}
                    {day.key === todayKey && " · today"}
                  </span>
                </button>
              );
            })}
            <div className="cal-tile">
              <span className="cal-tile-label">BEST SERVICE</span>
              <span className="cal-tile-value">
                {topService ? shortName(topService.question) : "–"} <i>{topService && `${formatAverage(topService.avg)} ★`}</i>
              </span>
              <span className="cal-tile-sub">the highest average this month</span>
            </div>
            <div className="cal-tile">
              <span className="cal-tile-label">NEEDS WORK</span>
              <span className="cal-tile-value">
                {lowService ? shortName(lowService.question) : "–"} <i>{lowService && `${formatAverage(lowService.avg)} ★`}</i>
              </span>
              <span className="cal-tile-sub">
                {monthStats.allEqual
                  ? "every service is level"
                  : `${(topService.avg - lowService.avg).toFixed(1)} ★ behind ${shortName(topService.question)}`}
              </span>
            </div>
          </div>
        )}
        {!loading && !error && (
          <div className="cal-key">
            <span className="cal-key-title">
              DAY COLOUR
              <br />= ITS AVERAGE
            </span>
            {TONES.map((tone, i) => (
              <button
                type="button"
                key={tone.id}
                className="cal-key-btn"
                aria-pressed={band === i}
                aria-label={`${tone.name}, average ${tone.words}, ${daysText(bandDays[i])}. ${band === i ? "Show every day" : "Show only these days"}`}
                onClick={() => setBand((b) => (b === i ? -1 : i))}
              >
                <span className={`cal-swatch big t-${tone.id}`} aria-hidden="true" />
                <span className="cal-key-words">
                  <span>
                    <b>{tone.name}</b> <span className="muted">{tone.range}</span>
                  </span>
                  <small>{daysText(bandDays[i])}</small>
                </span>
              </button>
            ))}
            <span className="cal-key-sep" aria-hidden="true" />
            <span className="cal-key-item">
              <span className="cal-swatch big is-today" aria-hidden="true" />
              <span className="cal-key-words">
                <b>Today</b>
                <small>updates live</small>
              </span>
            </span>
            <span className="cal-key-item">
              <span className="cal-swatch big is-future" aria-hidden="true" />
              <span className="cal-key-words">
                <b>Coming</b>
                <small>days ahead</small>
              </span>
            </span>
            <span className="cal-key-item">
              <span className="cal-swatch big is-empty" aria-hidden="true" />
              <span className="cal-key-words">
                <b>Faded</b>
                <small>no reviews</small>
              </span>
            </span>
          </div>
        )}
        {truncated && (
          <p className="msg">This month has over {MAX_ROWS.toLocaleString()} reviews; only the newest are counted.</p>
        )}

        {loading ? (
          showSkeleton && <CalendarSkeleton />
        ) : error ? (
          <div className="load-failed">
            <p className="msg">
              Couldn't load this month. Check the internet connection and try again.
            </p>
            <button className="tbtn" onClick={() => load()}>TRY AGAIN</button>
          </div>
        ) : (
          <div className="cal-body">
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
          {wide && (
            <aside className="cal-panel" key={panelDay ? panelDay.key : "none"} aria-label="Day details" aria-live="polite">
              {panelDay ? (
                <>
                  <div className="cal-panel-top">
                    {panelDay.key === todayKey ? (
                      <span className="cal-live">
                        <span className="cal-dot" aria-hidden="true" />
                        TODAY · UPDATES LIVE
                      </span>
                    ) : (
                      <span className="cal-panel-label">DAY DETAILS</span>
                    )}
                    {isCurrent && panelDay.key !== todayKey && (
                      <button type="button" className="tbtn cal-back" onClick={() => setPickedKey(null)}>
                        ← TODAY
                      </button>
                    )}
                    {panelDay.key === todayKey && flash > 0 && (
                      <span className="cal-flash" key={flash}>
                        +1 new review just now
                      </span>
                    )}
                  </div>
                  <DayBody day={panelDay} fresh={fresh} />
                </>
              ) : (
                <p className="day-empty">Pick a day to see its services and comments.</p>
              )}
            </aside>
          )}
          </div>
        )}
      </section>
      {openDay && !wide && <DayDetails day={openDay} fresh={fresh} onClose={closeDay} />}
    </>
  );
}
