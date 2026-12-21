import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Icon from "../../../../ui/Icon";
import { QUESTIONS } from "../../../../core/questions";
import { REVIEWS_LIMIT as MAX_ROWS, getLatest, getReviews, getStats, onNewReview } from "../../../../core/reviews";
import { onReset } from "../../lib/queryCache";
import { formatAverage } from "../../../../core/format";
import { LOW_RATING_MAX } from "../../../../config/settings";
import { toIsoDay } from "../../lib/timeFilter";
import { avgOf, questionAvg, summarize } from "../../lib/summary";
import useDelayed from "../../hooks/useDelayed";
import useMedia from "../../hooks/useMedia";
import { CalendarSkeleton } from "../../components/Skeleton";
import DayDetails, { DayBody, TONES, toneOf } from "./DayDetails";
import { DASHBOARD } from "../../../../errors";
import "./Calendar.css";

const REFRESH_MS = 60000; // also re-checks for new reviews, in case Realtime isn't switched on (not while hidden)
const DAY_COMMENTS = 1000; // most comments the day panel loads
// Kept while the dashboard is open. "branch|month start (ms)" → { key, stats, rows, truncated }: the month's totals
// (rows: its reviews, only while the database can't add up). "branch|YYYY-MM-DD" → that day's reviews with a comment.
const monthCache = new Map();
const dayCache = new Map();
const cacheKey = (branchId, month) => `${branchId || "all"}|${month.getTime()}`;
const dayCacheKey = (branchId, day) => `${branchId || "all"}|${day}`;
let countHere = false; // supabase/dashboard.sql not run yet: each month is counted here from its reviews (the old way)

// Forget everything loaded when reviews are deleted or another account signs in.
onReset(() => {
  monthCache.clear();
  dayCache.clear();
});
const WEEKDAYS = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i)); // Mon 1 Jan 2024 → Sun

const monthStart = (date) => new Date(date.getFullYear(), date.getMonth(), 1);
const addMonths = (date, n) => new Date(date.getFullYear(), date.getMonth() + n, 1);
const shortName = (question) => question.short || question.label;
const weekdayShort = (date) => date.toLocaleDateString([], { weekday: "short" });
const tileDate = (date) => date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
const withRows = (rows, truncated) => ({ stats: summarize(rows, QUESTIONS.map((q) => q.key), LOW_RATING_MAX), rows, truncated });

// A month's totals, added up by the database (small, quick however many reviews), else here from its reviews.
async function fetchMonth(month, branchId) {
  const from = month.toISOString();
  const to = addMonths(month, 1).toISOString();
  if (!countHere) {
    const { data, error } = await getStats(from, to, branchId);
    if (!error) return { data: { stats: data, rows: null, truncated: false } };
    if (!error.missing) return { error };
    countHere = true;
  }
  const { data, error, truncated } = await getReviews(from, to, branchId);
  return error ? { error } : { data: withRows(data || [], truncated) };
}

// One day's (or month's) numbers from its totals: average of every service answer, each service's average
// (best first), the best / lowest service, how many reviews had a low rating and how many a comment.
function dayStats(g) {
  if (!g || !g.n) return null;
  const services = QUESTIONS.map((question) => ({ question, avg: questionAvg(g, question.key) }))
    .filter((s) => s.avg)
    .sort((a, b) => b.avg - a.avg);
  const best = services[0];
  const worst = services[services.length - 1];
  return {
    count: g.n,
    avg: avgOf(g),
    services,
    best,
    worst,
    allEqual: !best || best.avg - worst.avg < 0.05,
    low: g.low,
    comments: g.comments,
  };
}

// CALENDAR: one card per day of the month, coloured by its average (five bands). Past days keep their final numbers; today's card glows
// and updates on its own as reviews come in; future days wait, empty. On top, the month in
// five tiles (average, best and weakest day, best service, the one that needs work). Wide screens show the
// picked day (today by default, live) in a side panel; phones open it in a popup. Has its own month picker.
// branchId: one branch, or null for every branch the account may see.
export default function CalendarTab({ branchId = null }) {
  const [now, setNow] = useState(() => new Date());
  const [month, setMonth] = useState(() => monthStart(new Date()));
  const [data, setData] = useState(() => monthCache.get(cacheKey(branchId, monthStart(new Date()))) || null);
  const [loading, setLoading] = useState(() => !monthCache.has(cacheKey(branchId, monthStart(new Date()))));
  const showSkeleton = useDelayed(loading);
  const [error, setError] = useState("");
  const [dayLoad, setDayLoad] = useState({ key: "", failed: false }); // the last day's comments that arrived (or failed)
  const [openKey, setOpenKey] = useState(null); // phones: the day popup
  const [pickedKey, setPickedKey] = useState(null); // wide screens: the day in the side panel (null: today)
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
  };

  const thisMonth = monthStart(now).getTime();
  const isCurrent = month.getTime() === thisMonth;
  const todayKey = toIsoDay(now);
  const shown = data && data.key === cacheKey(branchId, month) ? data : null; // never another month's numbers

  const load = useCallback(
    async (silent = false) => {
      const id = ++request.current;
      if (!silent) setLoading(true);
      const { data: next, error: loadError } = await fetchMonth(month, branchId);
      if (id !== request.current) return; // another month was picked meanwhile
      if (!loadError) {
        const entry = { key: cacheKey(branchId, month), ...next };
        monthCache.set(entry.key, entry);
        setData(entry);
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
    setData(cached);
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

  // Instant updates: each new review shows in its day's comments at once, and the totals are asked for again.
  useEffect(() => {
    if (!isCurrent) return undefined;
    return onNewReview((review) => {
      if (new Date(review.created_at) < month || (branchId && review.branch_id !== branchId)) return;
      const key = cacheKey(branchId, month);
      const cached = monthCache.get(key);
      if (cached && cached.rows) {
        if (cached.rows.some((r) => r.id === review.id)) return;
        const next = { key, ...withRows([review, ...cached.rows], cached.truncated) };
        monthCache.set(key, next);
        setData(next);
      } else {
        const dayKey = dayCacheKey(branchId, toIsoDay(new Date(review.created_at)));
        const comments = dayCache.get(dayKey);
        if (review.comment && comments && !comments.some((r) => r.id === review.id)) dayCache.set(dayKey, [review, ...comments]);
        load(true);
      }
      setFresh((prev) => new Set(prev).add(review.id));
      if (toIsoDay(new Date(review.created_at)) === toIsoDay(new Date())) setFlash((n) => n + 1);
      setNow(new Date());
    });
  }, [isCurrent, month, branchId, load]);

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

  // rows: that day's reviews where the month's reviews are here (the old way); else null, its comments load on their own
  const days = useMemo(() => {
    const totals = new Map((shown ? shown.stats.days : []).map((g) => [g.day, g]));
    const byDay = new Map();
    (shown && shown.rows ? shown.rows : []).forEach((review) => {
      const key = toIsoDay(new Date(review.created_at));
      if (!byDay.has(key)) byDay.set(key, []);
      byDay.get(key).push(review);
    });
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return Array.from({ length: count }, (_, i) => {
      const date = new Date(month.getFullYear(), month.getMonth(), i + 1);
      const key = toIsoDay(date);
      return { date, key, rows: shown && shown.rows ? byDay.get(key) || [] : null, stats: dayStats(totals.get(key)) };
    });
  }, [shown, month]);

  const monthStats = useMemo(() => dayStats(shown && shown.stats.all), [shown]);
  const rated = days.filter((d) => d.stats);
  const bestDay = rated.reduce((best, d) => (!best || d.stats.avg > best.stats.avg ? d : best), null);
  const worstDay = rated.reduce((worst, d) => (!worst || d.stats.avg < worst.stats.avg ? d : worst), null);
  const openDay = days.find((d) => d.key === openKey && d.stats);
  // the side panel: the day picked, else today, else (a past month) its last day with reviews
  const defaultDay = isCurrent ? days.find((d) => d.key === todayKey) : rated[rated.length - 1] || null;
  const panelDay = (pickedKey && days.find((d) => d.key === pickedKey && d.stats)) || defaultDay;

  // The day shown (panel or popup) with its comments: loaded once, and again when its totals count more.
  const shownDay = wide ? panelDay : openDay;
  const commentsKey = shownDay && !shownDay.rows && shownDay.stats ? dayCacheKey(branchId, shownDay.key) : "";
  const commentCount = shownDay && shownDay.stats ? shownDay.stats.comments : 0;
  useEffect(() => {
    if (!commentsKey || !commentCount || (dayCache.get(commentsKey) || []).length >= commentCount) return;
    const from = new Date(`${commentsKey.slice(commentsKey.indexOf("|") + 1)}T00:00:00`);
    const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1);
    getLatest("comments", from.toISOString(), to.toISOString(), branchId, DAY_COMMENTS).then(({ data: rows, error: dayError }) => {
      if (dayError) console.error("BLEND: couldn't load the day's comments", dayError);
      else dayCache.set(commentsKey, rows || []);
      setDayLoad({ key: commentsKey, failed: Boolean(dayError) });
    });
  }, [commentsKey, commentCount, branchId]);
  const withComments = (day) =>
    day.rows || !commentsKey
      ? day
      : { ...day, rows: dayCache.get(commentsKey) || null, failed: dayLoad.failed && dayLoad.key === commentsKey };
  const pickDay = (day) => {
    if (!wide) return setOpenKey(day.key);
    setPickedKey(day === defaultDay ? null : day.key);
    setFlash(0);
  };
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
        {shown && shown.truncated && (
          <p className="msg">This month has over {MAX_ROWS.toLocaleString()} reviews; only the newest are counted.</p>
        )}

        {loading ? (
          showSkeleton && <CalendarSkeleton />
        ) : error ? (
          <div className="load-failed">
            <p className="msg">
              {DASHBOARD.monthFailed}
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
                  <DayBody day={withComments(panelDay)} fresh={fresh} />
                </>
              ) : (
                <p className="day-empty">Pick a day to see its services and comments.</p>
              )}
            </aside>
          )}
          </div>
        )}
      </section>
      {openDay && !wide && <DayDetails day={withComments(openDay)} fresh={fresh} onClose={closeDay} />}
    </>
  );
}
